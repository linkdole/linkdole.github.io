package kr.linkdole.kkiri.tracker;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import com.getcapacitor.Bridge;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;

/**
 * 저절로 업데이트: 새 화면 파일을 받아 두었다가 갈아 끼운다. 위치 추적 같은 네이티브 부분은 바뀌지 않는다.
 * 새 화면이 20초 안에 '잘 열렸다'(liveOk)고 하지 않으면 앱에 들어 있던 화면으로 돌아가고, 그 버전은 다시 받지 않는다.
 */
class Live {
    static final int API = 1; // 화면이 부르는 네이티브 기능이 늘면 올린다. live.json 의 native 가 이보다 크면 받지 않는다
    private static final String BASE = "https://linkdole.github.io/kkiri/"; // 이 주소 말고는 받지 않는다
    private final Context app;
    private final Bridge bridge;
    private final SharedPreferences box;
    private final Handler main = new Handler(Looper.getMainLooper());
    private boolean front = false;
    private int seconds = 0;
    private boolean busy = false;

    Live(Context app, Bridge bridge) {
        this.app = app;
        this.bridge = bridge;
        box = app.getSharedPreferences("kkiri.live", Context.MODE_PRIVATE);
        String bin = "";
        try {
            PackageInfo p = app.getPackageManager().getPackageInfo(app.getPackageName(), 0);
            bin = p.versionName + "-" + p.getLongVersionCode() + "-" + p.lastUpdateTime;
        } catch (PackageManager.NameNotFoundException e) {
            // 내 앱은 늘 있다
        }
        if (!bin.equals(box.getString("bin", ""))) { // 설치 파일을 새로 깔았다. 앱 속 화면이 더 새것이다
            box.edit().clear().putString("bin", bin).commit();
            keepPath("");
            prune(null);
        }
        watch();
    }

    /** Capacitor 가 앱을 켤 때 읽는 자리 */
    private void keepPath(String path) {
        app.getSharedPreferences(com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME, Context.MODE_PRIVATE).edit().putString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, path).commit();
    }

    private String trial() {
        return box.getString("trial", "");
    }

    JSONArray bad() {
        try {
            return new JSONArray(box.getString("bad", "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    void front(boolean on) {
        front = on;
    }

    private final Runnable tick = new Runnable() {
        @Override
        public void run() {
            if (trial().isEmpty()) return;
            if (front) seconds++;
            if (seconds >= 20) back();
            else main.postDelayed(this, 1000);
        }
    };

    private void watch() {
        main.removeCallbacks(tick);
        seconds = 0;
        if (!trial().isEmpty()) main.postDelayed(tick, 1000);
    }

    private void back() {
        String v = trial();
        Log.i("kkiri", "새 화면 " + v + " 이 열리지 않아 되돌린다");
        box.edit().putString("bad", bad().put(v).toString()).remove("trial").commit();
        keepPath("");
        bridge.setServerAssetPath("public");
        prune(null);
    }

    private File folder(String v) {
        return new File(app.getFilesDir(), "live-" + v);
    }

    private List<File> folders() {
        File[] all = app.getFilesDir().listFiles((d, n) -> n.startsWith("live-"));
        return all == null ? new ArrayList<>() : Arrays.asList(all);
    }

    private void prune(String keep) {
        for (File f : folders()) if (keep == null || !f.equals(folder(keep))) wipe(f);
    }

    private static void wipe(File f) {
        File[] in = f.listFiles();
        if (in != null) for (File x : in) wipe(x);
        f.delete();
    }

    void ok(String v) {
        if (v.isEmpty() || !trial().equals(v)) return;
        Log.i("kkiri", "새 화면 " + v + " 확인");
        box.edit().remove("trial").commit();
        main.removeCallbacks(tick);
        prune(v);
    }

    boolean use(String v) {
        if (!fine(v) || !new File(folder(v), "index.html").exists()) return false;
        main.post(() -> {
            bridge.setServerBasePath(folder(v).getAbsolutePath());
            watch();
        });
        return true;
    }

    static boolean fine(String v) {
        return v.matches("[0-9]{1,4}(\\.[0-9]{1,4}){1,2}");
    }

    static String hash(byte[] d) {
        try {
            StringBuilder s = new StringBuilder();
            for (byte b : MessageDigest.getInstance("SHA-256").digest(d)) s.append(String.format("%02x", b));
            return s.substring(0, 32);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static byte[] all(InputStream in) throws IOException {
        try (InputStream i = in; ByteArrayOutputStream o = new ByteArrayOutputStream()) {
            byte[] b = new byte[16384];
            for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
            return o.toByteArray();
        }
    }

    /** 지금 가진 것 가운데 똑같은 파일 */
    private byte[] have(List<File> old, String path, String want) {
        for (File f : old) {
            File x = new File(f, path);
            if (!x.isFile()) continue;
            try {
                byte[] d = all(new FileInputStream(x));
                if (hash(d).equals(want)) return d;
            } catch (IOException e) {
                // 다음 것을 본다
            }
        }
        try {
            byte[] d = all(app.getAssets().open("public/" + path));
            return hash(d).equals(want) ? d : null;
        } catch (IOException e) {
            return null;
        }
    }

    private static byte[] load(String path, String want) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(BASE + android.net.Uri.encode(path, "/") + "?" + want).openConnection();
        c.setConnectTimeout(15_000);
        c.setReadTimeout(30_000);
        try {
            if (c.getResponseCode() != 200) throw new IOException("응답 " + c.getResponseCode() + " " + path);
            byte[] d = all(c.getInputStream());
            if (!hash(d).equals(want)) throw new IOException("다른 파일 " + path);
            return d;
        } finally {
            c.disconnect();
        }
    }

    /** files: "해시 경로" 줄들. 지금 가진 것과 같으면 베끼고, 다른 것만 내려받는다. 화면을 멈추지 않게 따로 부른다 */
    int fetch(String v, List<String> files) throws IOException {
        synchronized (this) {
            if (busy || !fine(v) || files.isEmpty() || files.size() > 5000) throw new IOException("받을 수 없음");
            busy = true;
        }
        try {
            File part = new File(app.getFilesDir(), "live-" + v + ".part");
            wipe(part);
            List<File> old = new ArrayList<>();
            for (File f : folders()) if (!f.getName().endsWith(".part")) old.add(f);
            int got = 0;
            for (String line : files) {
                int cut = line.indexOf(' ');
                String path = line.substring(cut + 1);
                if (cut != 32 || path.isEmpty() || path.startsWith("/") || Arrays.asList(path.split("/")).contains("..")) throw new IOException("이상한 경로");
                String want = line.substring(0, cut);
                byte[] d = have(old, path, want);
                if (d == null) {
                    d = load(path, want);
                    got++;
                }
                File to = new File(part, path);
                to.getParentFile().mkdirs();
                try (OutputStream o = new FileOutputStream(to)) {
                    o.write(d);
                }
            }
            if (!new File(part, "index.html").exists()) throw new IOException("첫 화면이 없음");
            wipe(folder(v));
            if (!part.renameTo(folder(v))) throw new IOException("옮기지 못함");
            // 다음에 앱을 새로 켜면 이 화면으로 시작한다
            box.edit().putString("trial", v).commit();
            keepPath(folder(v).getAbsolutePath());
            Log.i("kkiri", "새 화면 " + v + " 받음 (" + got + "개 내려받음)");
            return got;
        } finally {
            busy = false;
        }
    }
}
