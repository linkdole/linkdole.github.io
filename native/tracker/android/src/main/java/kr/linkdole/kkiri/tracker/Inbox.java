package kr.linkdole.kkiri.tracker;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** 앱을 닫아 두어도 가족의 도착·출발, 한마디, SOS 를 폰 알림으로 띄운다. 1분에 한 번 새 기록만 읽는다. */
final class Inbox {
    static final long EVERY_MS = 60_000;
    private static final String FAMILY = "kkiri.family", SOS = "kkiri.sos", KEY = "inbox";
    private final Context context;
    private final Vault vault;
    private final Uploader uploader;

    Inbox(Context context, Vault vault, Uploader uploader) {
        this.context = context;
        this.vault = vault;
        this.uploader = uploader;
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        NotificationChannel family = new NotificationChannel(FAMILY, "도착·출발과 한마디", NotificationManager.IMPORTANCE_DEFAULT);
        NotificationChannel sos = new NotificationChannel(SOS, "가족 SOS", NotificationManager.IMPORTANCE_HIGH);
        sos.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
        sos.enableVibration(true);
        sos.setVibrationPattern(new long[] { 0, 700, 300, 700, 300, 1200 });
        sos.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(family);
        nm.createNotificationChannel(sos);
    }

    void check(JSONObject config) {
        JSONArray rooms = config == null ? null : config.optJSONArray("rooms");
        if (rooms == null) return;
        JSONObject seen;
        try {
            seen = new JSONObject(vault.get(KEY));
        } catch (JSONException | NullPointerException e) {
            seen = new JSONObject();
        }
        boolean changed = false;
        for (int i = 0; i < rooms.length(); i++) {
            JSONObject room = rooms.optJSONObject(i);
            String gid = room.optString("gid");
            long now = System.currentTimeMillis();
            long from = seen.optLong(gid, 0);
            if (from == 0) {
                changed |= mark(seen, gid, now);
                continue;
            }
            // 오래 꺼져 있었으면 지난 일로 폰을 울리지 않는다
            JSONArray rows = uploader.eventsAfter(gid, Math.max(from, now - 30 * 60_000));
            if (rows == null) continue;
            for (int k = 0; k < rows.length(); k++) {
                JSONObject doc = rows.optJSONObject(k).optJSONObject("document");
                JSONObject f = doc == null ? null : doc.optJSONObject("fields");
                if (f == null) continue;
                long at = whole(f, "at");
                changed |= mark(seen, gid, Math.min(at, now));
                String line = line(f, config.optString("uid"), room.optJSONObject("alerts"));
                if (line != null && !TrackerService.foreground) show("sos".equals(text(f, "type")), line, doc.optString("name").hashCode());
            }
        }
        if (changed) vault.set(KEY, seen.toString());
    }

    private static boolean mark(JSONObject seen, String gid, long at) {
        try {
            seen.put(gid, at);
        } catch (JSONException e) {
            return false;
        }
        return true;
    }

    /** 나에게 알릴 한 줄. 알릴 것이 아니면 null */
    static String line(JSONObject f, String uid, JSONObject alerts) {
        org.json.JSONArray blocked = alerts == null ? null : alerts.optJSONArray("blocked"); // 내가 차단한 사람
        for (int i = 0; blocked != null && i < blocked.length(); i++) if (blocked.optString(i).equals(text(f, "uid"))) return null;
        if (uid.equals(text(f, "uid"))) return null;
        String who = text(f, "nickname"), place = text(f, "placeName");
        switch (text(f, "type")) {
            case "arrive":
                return wants(f, alerts, "i") ? who + " · " + place + " 도착" : null;
            case "leave":
                return wants(f, alerts, "o") ? who + " · " + place + "에서 출발" : null;
            case "msg":
                if ("near".equals(text(f, "kind"))) return wants(f, alerts, "n") ? who + " · " + place + " 곧 도착" : null;
                if ("city".equals(text(f, "kind"))) return who + " · " + text(f, "text");
                String to = text(f, "to");
                // 귤이 이모티콘은 [안녕!|hi] 로 적혀 오므로 말만 보여 준다
                return to.isEmpty() || to.equals(uid) ? who + ": " + text(f, "text").replaceFirst("^\\[([^\\]|]+)\\|[a-z]+\\]", "$1") : null;
            case "sos":
                return who + " 긴급 호출! 눌러서 위치를 확인하세요";
            case "sosEnd":
                return who + " SOS를 해제했습니다";
            default:
                return null;
        }
    }

    /** 내가 이 장소에서 이 사람의 알림을 골랐는지. src/services/alerts.js 의 wantsAlert 와 같은 규칙 */
    private static boolean wants(JSONObject f, JSONObject alerts, String kind) {
        JSONObject mine = alerts == null ? null : alerts.optJSONObject(text(f, "placeId"));
        JSONObject flag = f.optJSONObject("notify");
        boolean on = flag != null && flag.optBoolean("booleanValue");
        if (mine != null) on = mine.optBoolean("on", on);
        JSONObject who = mine == null ? null : mine.optJSONObject("who");
        return on && (who == null ? "io" : who.optString(text(f, "uid"), "io")).contains(kind);
    }

    private static String text(JSONObject f, String key) {
        JSONObject v = f.optJSONObject(key);
        return v == null ? "" : v.optString("stringValue");
    }

    private static long whole(JSONObject f, String key) {
        JSONObject v = f.optJSONObject(key);
        return v == null ? 0 : v.optLong("integerValue", 0);
    }

    private void show(boolean sos, String line, int id) {
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
        Intent open = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        PendingIntent tap = open == null ? null : PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE);
        context.getSystemService(NotificationManager.class).notify(id, new NotificationCompat.Builder(context, sos ? SOS : FAMILY)
            .setSmallIcon(R.drawable.ic_stat_kkiri)
            .setColor(sos ? 0xFFC0392B : 0xFF6F4F7F)
            .setContentTitle(sos ? "SOS" : "끼리")
            .setContentText(line)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(line))
            .setCategory(sos ? NotificationCompat.CATEGORY_ALARM : NotificationCompat.CATEGORY_MESSAGE)
            .setPriority(sos ? NotificationCompat.PRIORITY_MAX : NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .setContentIntent(tap)
            .build());
    }
}
