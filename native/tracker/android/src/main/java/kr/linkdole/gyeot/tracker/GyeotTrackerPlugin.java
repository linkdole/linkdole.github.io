package kr.linkdole.gyeot.tracker;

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
    name = "GyeotTracker",
    permissions = {
        @Permission(alias = "location", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
        @Permission(alias = "background", strings = { Manifest.permission.ACCESS_BACKGROUND_LOCATION }),
        @Permission(alias = "note", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class GyeotTrackerPlugin extends Plugin {
    @Override
    protected void handleOnResume() {
        TrackerService.screen(getContext(), true);
        TrackerService.sync(getContext());
        notifyListeners("status", state());
    }

    @Override
    protected void handleOnPause() {
        TrackerService.screen(getContext(), false);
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
