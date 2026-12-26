package com.linkdole.nearbynames;

import android.Manifest;
import android.annotation.SuppressLint;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanSettings;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.location.LocationManager;
import android.net.wifi.ScanResult;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import androidx.core.content.ContextCompat;
import androidx.core.location.LocationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import java.util.HashMap;
import java.util.Map;

/** 주변 Wi-Fi·블루투스 기기의 이름과 신호 세기만 읽는다. 연결하거나 저장하지 않는다. */
@CapacitorPlugin(
    name = "NearbyNames",
    permissions = {
        @Permission(alias = "wifi", strings = { Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION }),
        @Permission(alias = "bluetooth", strings = { Manifest.permission.BLUETOOTH_SCAN })
    }
)
public class NearbyNamesPlugin extends Plugin {

    private static final long WIFI_TIMEOUT_MS = 8000;
    private static final long BLUETOOTH_SCAN_MS = 6000;
    private final Handler main = new Handler(Looper.getMainLooper());

    @PluginMethod
    public void wifi(PluginCall call) {
        if (!granted(Manifest.permission.ACCESS_FINE_LOCATION)) {
            call.reject("denied", "DENIED");
            return;
        }
        if (locationOff()) {
            call.reject("location off", "LOCATION_OFF");
            return;
        }
        WifiManager wifi = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (wifi == null) {
            call.reject("no wifi", "FAILED");
            return;
        }
        if (!wifi.isWifiEnabled() && !wifi.isScanAlwaysAvailable()) {
            call.reject("wifi off", "WIFI_OFF");
            return;
        }
        main.post(() -> scanWifi(call, wifi));
    }

    private void scanWifi(PluginCall call, WifiManager wifi) {
        Context context = getContext();
        boolean[] done = { false };
        BroadcastReceiver[] receiver = { null };
        Runnable finish = () -> {
            if (done[0]) return;
            done[0] = true;
            context.unregisterReceiver(receiver[0]);
            deliverWifi(call, wifi);
        };
        receiver[0] = new BroadcastReceiver() {
            @Override
            public void onReceive(Context c, Intent intent) {
                finish.run();
            }
        };
        ContextCompat.registerReceiver(
            context,
            receiver[0],
            new IntentFilter(WifiManager.SCAN_RESULTS_AVAILABLE_ACTION),
            ContextCompat.RECEIVER_NOT_EXPORTED
        );
        // 안드로이드는 2분에 4번까지만 새로 읽게 한다. 막히면 휴대폰이 마지막으로 읽은 목록을 쓴다.
        if (wifi.startScan()) main.postDelayed(finish, WIFI_TIMEOUT_MS);
        else finish.run();
    }

    @SuppressLint("MissingPermission")
    private void deliverWifi(PluginCall call, WifiManager wifi) {
        try {
            JSArray items = new JSArray();
            for (ScanResult r : wifi.getScanResults()) items.put(item(r.SSID, r.level));
            call.resolve(new JSObject().put("items", items));
        } catch (SecurityException e) {
            call.reject("denied", "DENIED", e);
        }
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    public void bluetooth(PluginCall call) {
        boolean modern = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S;
        if (!granted(modern ? Manifest.permission.BLUETOOTH_SCAN : Manifest.permission.ACCESS_FINE_LOCATION)) {
            call.reject("denied", "DENIED");
            return;
        }
        if (!modern && locationOff()) {
            call.reject("location off", "LOCATION_OFF");
            return;
        }
        BluetoothManager manager = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
        BluetoothAdapter adapter = manager == null ? null : manager.getAdapter();
        if (adapter == null) {
            call.reject("no bluetooth", "FAILED");
            return;
        }
        BluetoothLeScanner scanner = adapter.isEnabled() ? adapter.getBluetoothLeScanner() : null;
        if (scanner == null) {
            call.reject("bluetooth off", "BLUETOOTH_OFF");
            return;
        }
        main.post(() -> scanBluetooth(call, scanner));
    }

    @SuppressLint("MissingPermission")
    private void scanBluetooth(PluginCall call, BluetoothLeScanner scanner) {
        Map<String, Integer> found = new HashMap<>();
        boolean[] done = { false };
        ScanCallback callback = new ScanCallback() {
            @Override
            public void onScanResult(int type, android.bluetooth.le.ScanResult r) {
                String name = r.getScanRecord() == null ? null : r.getScanRecord().getDeviceName();
                if (name != null && !name.isEmpty()) found.merge(name, r.getRssi(), Math::max);
            }

            @Override
            public void onScanFailed(int error) {
                main.post(() -> {
                    if (done[0]) return;
                    done[0] = true;
                    call.reject("scan failed " + error, "FAILED");
                });
            }
        };
        try {
            scanner.startScan(null, new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), callback);
        } catch (SecurityException e) {
            call.reject("denied", "DENIED", e);
            return;
        }
        main.postDelayed(
            () -> {
                if (done[0]) return;
                done[0] = true;
                try {
                    scanner.stopScan(callback);
                } catch (RuntimeException ignored) {
                    // 읽는 동안 블루투스를 끈 경우
                }
                JSArray items = new JSArray();
                found.forEach((name, rssi) -> items.put(item(name, rssi)));
                call.resolve(new JSObject().put("items", items));
            },
            BLUETOOTH_SCAN_MS
        );
    }

    private static JSObject item(String name, int signal) {
        return new JSObject().put("name", name == null ? "" : name).put("signal", signal);
    }

    private boolean granted(String permission) {
        return ContextCompat.checkSelfPermission(getContext(), permission) == PackageManager.PERMISSION_GRANTED;
    }

    private boolean locationOff() {
        LocationManager location = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && location != null && !LocationManagerCompat.isLocationEnabled(location);
    }
}
