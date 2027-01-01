package kr.linkdole.kkiri.tracker;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorManager;
import android.hardware.TriggerEvent;
import android.hardware.TriggerEventListener;
import android.location.Location;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.os.SystemClock;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import com.google.android.gms.location.CurrentLocationRequest;
import com.google.android.gms.location.FusedLocationProviderClient;
import com.google.android.gms.location.LocationCallback;
import com.google.android.gms.location.LocationRequest;
import com.google.android.gms.location.LocationResult;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;
import java.io.InputStream;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * 앱 화면과 상관없이 도는 위치 추적기.
 * 움직이는 동안은 GPS 로, 3분 넘게 제자리면 GPS 를 끄고 와이파이·기지국으로 2분마다 대강만 살핀다.
 * 도착·출발 같은 판단은 아이폰과 함께 쓰는 kkiri-brain.js 가 한다.
 */
public class TrackerService extends Service {
    private static final String TAG = "kkiri", CHANNEL = "kkiri.location";
    private static final int NOTE = 4711;
    static volatile boolean foreground = false;
    static volatile String mode = "";
    /** 화면을 보고 있는 동안 GPS 가 주는 대로 화면에 넘긴다. 내 얼굴이 끊기지 않고 움직이게 */
    interface Watcher { void fix(JSONObject f); }
    static volatile Watcher watcher;
    private static volatile TrackerService live;

    private HandlerThread thread;
    private Handler work;
    private Vault vault;
    private Uploader uploader;
    private Inbox inbox;
    private Brain brain;
    private JSONObject config;
    private Object state = JSONObject.NULL;
    private FusedLocationProviderClient fused;
    private String applied = "";
    private long lastWake = 0;
    private long lastPeek = 0;
    private long lastFix = 0;
    private long placesAt = 0;

    static boolean canLocate(Context c) {
        return ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    static boolean always(Context c) {
        return canLocate(c) && (Build.VERSION.SDK_INT < 29
            || ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED);
    }

    /** 저장된 설정대로 켜거나, 이미 켜져 있으면 바뀐 설정을 알린다 */
    static void sync(Context c) {
        TrackerService s = live;
        if (new Vault(c).get(Vault.CONFIG) == null) {
            if (s != null) s.work.post(s::quit);
            return;
        }
        if (s != null) s.work.post(s::reload);
        else if (canLocate(c)) {
            try {
                ContextCompat.startForegroundService(c, new Intent(c, TrackerService.class));
            } catch (RuntimeException e) {
                Log.w(TAG, "아직 켤 수 없음", e); // 다음에 앱을 열 때 켜진다
            }
        }
    }

    static void screen(Context c, boolean on) {
        foreground = on;
        TrackerService s = live;
        if (s != null) s.work.post(() -> s.process(null, false));
    }

    static void forget(Context c, String gid) {
        TrackerService s = live;
        if (s != null) s.work.post(() -> s.forgetCells(gid));
    }

    @Override
    public void onCreate() {
        super.onCreate();
        vault = new Vault(this);
        fused = LocationServices.getFusedLocationProviderClient(this);
        thread = new HandlerThread("kkiri");
        thread.start();
        work = new Handler(thread.getLooper());
        live = this;
        work.post(this::boot);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try {
            ServiceCompat.startForeground(this, NOTE, note(), Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0);
        } catch (RuntimeException e) {
            Log.w(TAG, "앞에서 켜지 못함", e);
            stopSelf();
            return START_NOT_STICKY;
        }
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        live = null;
        mode = "";
        fused.removeLocationUpdates(callback);
        thread.quitSafely();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private Notification note() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        NotificationChannel ch = new NotificationChannel(CHANNEL, "위치 공유", NotificationManager.IMPORTANCE_LOW);
        ch.setShowBadge(false);
        nm.createNotificationChannel(ch);
        Intent open = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent tap = open == null ? null : PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_kkiri)
            .setColor(0xFF6F4F7F)
            .setContentTitle("가족에게 위치를 알리는 중")
            .setContentText("앱의 설정에서 끌 수 있습니다")
            .setOngoing(true)
            .setContentIntent(tap)
            .build();
    }

    /* ───── 여기부터는 작업 스레드 ───── */

    private void boot() {
        try (InputStream in = getAssets().open("kkiri-brain.js")) {
            java.io.ByteArrayOutputStream buf = new java.io.ByteArrayOutputStream();
            byte[] part = new byte[8192];
            for (int n; (n = in.read(part)) > 0; ) buf.write(part, 0, n);
            brain = new Brain(buf.toString("UTF-8"));
        } catch (java.io.IOException | RuntimeException e) {
            Log.e(TAG, "판단 코드를 열지 못함", e);
            stopSelf();
            return;
        }
        uploader = new Uploader(vault, new Uploader.Listener() {
            @Override
            public void refused(String gid) {
                work.post(() -> dropRoom(gid));
            }

            @Override
            public void signedOut() {
                vault.set(Vault.CONFIG, null);
                work.post(TrackerService.this::quit);
            }
        });
        try {
            state = new JSONObject(vault.get(Vault.STATE));
        } catch (JSONException | NullPointerException e) {
            state = JSONObject.NULL;
        }
        reload();
        inbox = new Inbox(this, vault, uploader);
        work.postDelayed(tick, 30_000);
        work.post(mail);
    }

    private final Runnable mail = new Runnable() {
        @Override
        public void run() {
            try {
                inbox.check(config);
                refreshPlaces();
            } catch (RuntimeException e) {
                Log.e(TAG, "가족 소식 확인 실패", e);
            }
            work.postDelayed(this, Inbox.EVERY_MS);
        }
    };

    private void reload() {
        if (uploader == null) return;
        JSONObject next;
        try {
            next = new JSONObject(vault.get(Vault.CONFIG));
        } catch (JSONException | NullPointerException e) {
            quit();
            return;
        }
        if (config != null && !config.optString("uid").equals(next.optString("uid"))) state = JSONObject.NULL;
        config = next;
        uploader.use(config);
        uploader.signedInAgain();
        Set<String> gids = new HashSet<>();
        JSONArray rooms = config.optJSONArray("rooms");
        for (int i = 0; rooms != null && i < rooms.length(); i++) gids.add(rooms.optJSONObject(i).optString("gid"));
        uploader.keepOnly(gids);
        process(null, false);
    }

    /** 앱을 닫아 둔 동안 다른 가족이 넣거나 고친 장소를 받아 온다. 화면이 열려 있으면 화면이 넘겨준다 */
    private void refreshPlaces() {
        long now = SystemClock.elapsedRealtime();
        if (config == null || foreground || (placesAt != 0 && now - placesAt < ("rest".equals(mode) ? 60 : 10) * 60_000L)) return;
        placesAt = now;
        JSONArray rooms = config.optJSONArray("rooms");
        boolean changed = false;
        for (int i = 0; rooms != null && i < rooms.length(); i++) {
            JSONObject room = rooms.optJSONObject(i);
            String reply = uploader.places(room.optString("gid"));
            if (foreground) return;
            if (reply == null) {
                placesAt = now - 8 * 60_000L; // 못 읽었으면 조금 뒤에 다시
                if (placesAt == 0) placesAt = 1;
                continue;
            }
            try {
                JSONArray list = new JSONArray(brain.places(reply));
                if (list.toString().equals(String.valueOf(room.optJSONArray("places")))) continue;
                room.put("places", list);
                changed = true;
                Log.i(TAG, "장소 " + list.length() + "곳으로 새로 받음");
            } catch (JSONException e) {
                Log.w(TAG, "장소를 읽지 못함", e);
            }
        }
        if (changed) vault.set(Vault.CONFIG, config.toString());
    }

    private void quit() {
        vault.set(Vault.STATE, null);
        vault.set(Vault.QUEUE, null);
        fused.removeLocationUpdates(callback);
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    private void dropRoom(String gid) {
        JSONArray rooms = config.optJSONArray("rooms"), left = new JSONArray();
        for (int i = 0; rooms != null && i < rooms.length(); i++) if (!gid.equals(rooms.optJSONObject(i).optString("gid"))) left.put(rooms.optJSONObject(i));
        try {
            config.put("rooms", left);
        } catch (JSONException e) {
            return;
        }
        vault.set(Vault.CONFIG, left.length() == 0 ? null : config.toString());
        if (left.length() == 0) quit();
    }

    private void forgetCells(String gid) {
        if (!(state instanceof JSONObject)) return;
        try {
            JSONObject s = (JSONObject) state;
            s.put("lastPoint", JSONObject.NULL);
            JSONObject room = s.getJSONObject("rooms").optJSONObject(gid);
            if (room != null) room.put("cells", new JSONArray());
            vault.set(Vault.STATE, s.toString());
        } catch (JSONException e) {
            // 지울 것이 없다
        }
    }

    private final Runnable tick = new Runnable() {
        @Override
        public void run() {
            process(null, false);
            if ("rest".equals(mode) && SystemClock.elapsedRealtime() - lastPeek > (motionSensor() == null ? 290_000 : 890_000)) peek();
            work.postDelayed(this, foreground ? 15_000 : "rest".equals(mode) ? 120_000 : 30_000);
        }
    };

    private final LocationCallback callback = new LocationCallback() {
        @Override
        public void onLocationResult(LocationResult r) {
            Location l = r.getLastLocation();
            if (l == null || ageMs(l) >= 60_000) return;
            Watcher w = watcher;
            if (foreground && w != null) {
                try {
                    w.fix(fix(l));
                } catch (JSONException e) {
                    Log.w(TAG, "화면에 넘기지 못함", e);
                }
            }
            // 화면에는 1초마다 보이되, 판단과 올리기는 몇 초에 한 번이면 된다
            long now = SystemClock.elapsedRealtime();
            if (foreground && !"rest".equals(mode) && now - lastFix < 1_900) return;
            lastFix = now;
            process(l, false);
        }
    };

    /** 와이파이·기지국 위치는 옛 자리를 되풀이할 때가 있어, 가끔 GPS 를 잠깐 켜서 그대로 있는지 본다 */
    @SuppressWarnings("MissingPermission")
    private void peek() {
        if (!canLocate(this)) return;
        lastPeek = SystemClock.elapsedRealtime();
        CurrentLocationRequest req = new CurrentLocationRequest.Builder().setPriority(Priority.PRIORITY_HIGH_ACCURACY).setMaxUpdateAgeMillis(5_000).setDurationMillis(15_000).build();
        fused.getCurrentLocation(req, null).addOnFailureListener(e -> Log.w(TAG, "잠깐 확인 실패", e)).addOnSuccessListener(l -> {
            Log.i(TAG, l == null ? "잠깐 확인: 위치 없음" : "잠깐 확인: " + ageMs(l) / 1000 + "초 전 값, 오차 " + Math.round(l.getAccuracy()) + "m");
            if (l == null || live != this) return;
            work.post(() -> process(l, false));
        });
    }

    static long ageMs(Location l) {
        return (SystemClock.elapsedRealtimeNanos() - l.getElapsedRealtimeNanos()) / 1_000_000;
    }

    static JSONObject fix(Location l) throws JSONException {
        return new JSONObject()
            .put("lat", l.getLatitude()).put("lng", l.getLongitude())
            .put("accuracy", l.hasAccuracy() ? l.getAccuracy() : 100)
            .put("speed", l.hasSpeed() ? (Object) (double) l.getSpeed() : JSONObject.NULL)
            .put("heading", l.hasBearing() ? (Object) (double) l.getBearing() : JSONObject.NULL)
            .put("time", System.currentTimeMillis() - ageMs(l));
    }

    private void process(Location l, boolean wake) {
        if (config == null || brain == null) return;
        try {
            Intent b = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            int level = b == null ? -1 : b.getIntExtra(BatteryManager.EXTRA_LEVEL, -1), scale = b == null ? 100 : b.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
            JSONObject in = new JSONObject()
                .put("config", config).put("state", state).put("now", System.currentTimeMillis())
                .put("foreground", foreground).put("wake", wake)
                .put("battery", level < 0 ? JSONObject.NULL : (Object) Math.round(level * 100f / scale))
                .put("charging", b == null ? JSONObject.NULL : (Object) (b.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0))
                .put("fix", l == null ? JSONObject.NULL : fix(l));
            JSONObject out = new JSONObject(brain.run(in.toString()));
            state = out.getJSONObject("state");
            vault.set(Vault.STATE, state.toString());
            apply(out.optString("mode", "active"));
            uploader.add(out.getJSONArray("commits"));
        } catch (JSONException | RuntimeException e) {
            Log.e(TAG, "위치 처리 실패", e);
        }
        uploader.flush();
    }

    @SuppressWarnings("MissingPermission")
    private void apply(String next) {
        mode = next;
        String key = next + foreground;
        if (key.equals(applied) || !canLocate(this)) return;
        applied = key;
        Log.i(TAG, "상태 " + key);
        boolean rest = "rest".equals(next);
        long every = rest ? 120_000 : foreground ? 1_000 : 10_000;
        LocationRequest req = new LocationRequest.Builder(rest ? Priority.PRIORITY_BALANCED_POWER_ACCURACY : Priority.PRIORITY_HIGH_ACCURACY, every)
            .setMinUpdateIntervalMillis(every / 2)
            .setMinUpdateDistanceMeters(rest ? 0 : foreground ? 0 : 10)
            .build();
        fused.removeLocationUpdates(callback);
        fused.requestLocationUpdates(req, callback, thread.getLooper());
        if (rest) watchMotion();
    }

    /** 쉬는 동안 걷기 시작하면 바로 알아챈다 (센서가 없는 폰은 peek 를 더 자주 한다) */
    private void watchMotion() {
        Sensor sensor = motionSensor();
        if (sensor != null) getSystemService(SensorManager.class).requestTriggerSensor(motion, sensor);
    }

    private Sensor motionSensor() {
        SensorManager sm = getSystemService(SensorManager.class);
        return sm == null ? null : sm.getDefaultSensor(Sensor.TYPE_SIGNIFICANT_MOTION);
    }

    private final TriggerEventListener motion = new TriggerEventListener() {
        @Override
        public void onTrigger(TriggerEvent event) {
            if (live != TrackerService.this) return;
            work.post(() -> {
                if (!"rest".equals(mode)) return;
                long now = SystemClock.elapsedRealtime();
                if (now - lastWake < 10 * 60_000) {
                    work.postDelayed(TrackerService.this::watchMotion, 60_000);
                    return;
                }
                lastWake = now;
                process(null, true);
            });
        }
    };
}
