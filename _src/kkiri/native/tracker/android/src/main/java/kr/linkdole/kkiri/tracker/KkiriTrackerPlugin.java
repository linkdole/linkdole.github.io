package kr.linkdole.kkiri.tracker;

import android.Manifest;
import android.content.Intent;
import android.location.Location;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.android.gms.location.CurrentLocationRequest;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** 앱 화면(자바스크립트)과 TrackerService 를 잇는다 */
@CapacitorPlugin(
    name = "KkiriTracker",
    permissions = {
        @Permission(alias = "location", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
        @Permission(alias = "background", strings = { Manifest.permission.ACCESS_BACKGROUND_LOCATION }),
        @Permission(alias = "note", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class KkiriTrackerPlugin extends Plugin {
    @Override
    protected void handleOnResume() {
        live.front(true);
        TrackerService.screen(getContext(), true);
        TrackerService.sync(getContext());
        notifyListeners("status", state());
    }

    @Override
    protected void handleOnPause() {
        live.front(false);
        TrackerService.screen(getContext(), false);
    }

    private String link = "";
    private Live live;

    /** 화면을 저절로 새것으로 (Live.java) */
    @PluginMethod
    public void live(PluginCall call) {
        call.resolve(new JSObject().put("api", Live.API).put("bad", live.bad()));
    }

    @PluginMethod
    public void liveFetch(PluginCall call) {
        String version = call.getString("version", "");
        java.util.List<String> files = java.util.Arrays.asList(call.getString("files", "").split("\n"));
        new Thread(() -> {
            try {
                call.resolve(new JSObject().put("got", live.fetch(version, files)));
            } catch (java.io.IOException | RuntimeException e) {
                call.reject(String.valueOf(e.getMessage()));
            }
        }, "kkiri-live").start();
    }

    @PluginMethod
    public void liveUse(PluginCall call) {
        if (live.use(call.getString("version", ""))) call.resolve();
        else call.reject("없는 버전");
    }

    @PluginMethod
    public void liveOk(PluginCall call) {
        live.ok(call.getString("version", ""));
        call.resolve();
    }

    @Override
    public void load() {
        live = new Live(getContext().getApplicationContext(), getBridge());
        keep(getActivity().getIntent());
        TrackerService.watcher = (f) -> {
            try {
                notifyListeners("fix", JSObject.fromJSONObject(f));
            } catch (JSONException e) {
                // 다음 것을 기다린다
            }
        };
    }

    @Override
    protected void handleOnDestroy() {
        TrackerService.watcher = null;
        super.handleOnDestroy();
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (keep(intent)) notifyListeners("link", new JSObject());
    }

    private boolean keep(Intent intent) {
        Uri uri = intent == null ? null : intent.getData();
        if (uri == null || !"kkiri".equals(uri.getScheme())) return false;
        // 최근 앱 목록에서 다시 연 것이면 지난 초대장이다
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return false;
        link = uri.toString();
        return true;
    }

    /** 초대장으로 열렸으면 그 주소를 한 번만 돌려준다 */
    @PluginMethod
    public void takeLink(PluginCall call) {
        call.resolve(new JSObject().put("url", link));
        link = "";
    }

    private JSObject state() {
        boolean can = TrackerService.canLocate(getContext());
        PermissionState p = getPermissionState("location");
        PowerManager pm = getContext().getSystemService(PowerManager.class);
        JSObject o = new JSObject();
        o.put("permission", TrackerService.always(getContext()) ? "always" : can ? "whenInUse" : p == PermissionState.DENIED ? "denied" : "ask");
        o.put("precise", getContext().checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED);
        o.put("battery", pm == null || pm.isIgnoringBatteryOptimizations(getContext().getPackageName()));
        o.put("mode", TrackerService.mode);
        o.put("lastOkAt", Uploader.lastOkAt);
        o.put("lastError", Uploader.lastError);
        return o;
    }

    @PluginMethod
    public void status(PluginCall call) {
        call.resolve(state());
    }

    @PluginMethod
    public void configure(PluginCall call) {
        try {
            JSONObject json = new JSONObject(call.getString("json", "{}"));
            Vault vault = new Vault(getContext());
            JSONArray rooms = json.optJSONArray("rooms");
            Object token = json.remove("refreshToken");
            if (token instanceof String) vault.set(Vault.REFRESH, (String) token);
            vault.set(Vault.CONFIG, rooms == null || rooms.length() == 0 ? null : json.toString());
            TrackerService.sync(getContext());
            call.resolve(state());
        } catch (JSONException e) {
            call.reject("bad json");
        }
    }

    /** 위치 → 알림 표시 → '항상 허용' 순서로, 부를 때마다 한 단계씩 묻는다 */
    @PluginMethod
    public void ask(PluginCall call) {
        if (!TrackerService.canLocate(getContext())) requestPermissionForAlias("location", call, "asked");
        else if (!TrackerService.always(getContext())) requestPermissionForAlias("background", call, "asked");
        else call.resolve(state());
    }

    @PermissionCallback
    private void asked(PluginCall call) {
        TrackerService.sync(getContext());
        if (Build.VERSION.SDK_INT >= 33 && TrackerService.canLocate(getContext()) && getPermissionState("note") == PermissionState.PROMPT) {
            requestPermissionForAlias("note", call, "askedNote");
            return;
        }
        call.resolve(state());
    }

    @PermissionCallback
    private void askedNote(PluginCall call) {
        call.resolve(state());
    }

    /** 배터리 절약 때문에 폰이 앱을 재우지 않게 */
    @PluginMethod
    @SuppressWarnings("BatteryLife")
    public void askBattery(PluginCall call) {
        try {
            getActivity().startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getContext().getPackageName())));
        } catch (RuntimeException e) {
            getActivity().startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
        }
        call.resolve();
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        getActivity().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName())));
        call.resolve();
    }

    @PluginMethod
    @SuppressWarnings("MissingPermission")
    public void getCurrent(PluginCall call) {
        if (!TrackerService.canLocate(getContext())) {
            requestPermissionForAlias("location", call, "askedForCurrent");
            return;
        }
        CurrentLocationRequest req = new CurrentLocationRequest.Builder().setPriority(Priority.PRIORITY_HIGH_ACCURACY).setMaxUpdateAgeMillis(15_000).setDurationMillis(10_000).build();
        LocationServices.getFusedLocationProviderClient(getContext()).getCurrentLocation(req, null).addOnCompleteListener(t -> {
            Location l = t.isSuccessful() ? t.getResult() : null;
            try {
                if (l == null) call.reject("unavailable");
                else call.resolve(JSObject.fromJSONObject(TrackerService.fix(l)));
            } catch (JSONException e) {
                call.reject("unavailable");
            }
        });
    }

    @PermissionCallback
    private void askedForCurrent(PluginCall call) {
        if (TrackerService.canLocate(getContext())) getCurrent(call);
        else call.reject("denied");
    }

    @PluginMethod
    public void forget(PluginCall call) {
        TrackerService.forget(getContext(), call.getString("gid", ""));
        call.resolve();
    }
}
