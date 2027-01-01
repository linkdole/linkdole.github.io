package kr.linkdole.kkiri.tracker;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** 판단 결과를 Firestore 로 보낸다. 인터넷이 끊기면 모아 두었다가 이어서 보낸다. 작업 스레드에서만 부른다. */
final class Uploader {
    interface Listener {
        /** 그룹에서 빠져 더는 쓸 수 없을 때 */
        void refused(String gid);
        /** 로그인이 무효가 됐을 때 */
        void signedOut();
    }

    static volatile long lastOkAt = 0;
    static volatile String lastError = "";

    private final Vault vault;
    private final Listener listener;
    private final List<JSONObject> queue = new ArrayList<>();
    private String apiKey = "", projectId = "", server = "", idToken;
    private long idTokenUntil = 0;

    Uploader(Vault vault, Listener listener) {
        this.vault = vault;
        this.listener = listener;
        try {
            JSONArray saved = new JSONArray(vault.get(Vault.QUEUE));
            for (int i = 0; i < saved.length(); i++) queue.add(saved.getJSONObject(i));
        } catch (JSONException | NullPointerException e) {
            // 남은 것이 없다
        }
    }

    void use(JSONObject config) {
        apiKey = config.optString("apiKey");
        projectId = config.optString("projectId");
        server = config.optString("server");
    }

    void signedInAgain() {
        idToken = null;
    }

    void add(JSONArray commits) {
        for (int i = 0; i < commits.length(); i++) {
            JSONObject c = commits.optJSONObject(i);
            String gid = c.optString("gid");
            // 위치는 마지막 것만 보내면 된다
            if ("location".equals(c.optString("kind"))) queue.removeIf(q -> "location".equals(q.optString("kind")) && gid.equals(q.optString("gid")));
            queue.add(c);
        }
        while (queue.size() > 400) queue.remove(0);
        save();
    }

    void keepOnly(Set<String> gids) {
        if (queue.removeIf(q -> !gids.contains(q.optString("gid")))) save();
    }

    private void save() {
        vault.set(Vault.QUEUE, queue.isEmpty() ? null : new JSONArray(queue).toString());
    }

    void flush() {
        boolean retried = false;
        boolean changed = false;
        while (!queue.isEmpty()) {
            JSONObject job = queue.get(0);
            String token = token();
            if (token == null) break;
            JSONObject body = new JSONObject();
            try {
                body.put("writes", job.getJSONArray("writes"));
            } catch (JSONException e) {
                queue.remove(0);
                continue;
            }
            Reply r = post("https://firestore.googleapis.com/v1/projects/" + projectId + "/databases/(default)/documents:commit", body, token);
            if (r.code == 401 && !retried) {
                idToken = null;
                retried = true;
                continue;
            }
            boolean refused = r.code == 400 || r.code == 403 || r.code == 404 || r.code == 409;
            lastError = r.code == 200 ? "" : "commit " + r.code;
            if (r.code == 200) lastOkAt = System.currentTimeMillis();
            else if (!refused) break;
            if (r.code == 200 && "event".equals(job.optString("kind"))) tellServer(job, token);
            queue.remove(job);
            changed = true;
            retried = false;
            if (r.code == 403 && "location".equals(job.optString("kind"))) listener.refused(job.optString("gid"));
        }
        if (changed) save();
    }

    /** 기록을 남긴 뒤 알림 서버에 알린다. 앱을 닫아 둔 가족 아이폰이 바로 울린다 */
    private void tellServer(JSONObject job, String token) {
        if (server.isEmpty()) return;
        try {
            String name = job.getJSONArray("writes").getJSONObject(0).getJSONObject("update").getString("name");
            post(server + "/notify", new JSONObject().put("gid", job.getString("gid")).put("id", name.substring(name.lastIndexOf('/') + 1)), token);
        } catch (JSONException e) {
            // 기록은 이미 남았으므로 알림만 건너뛴다
        }
    }

    private String token() {
        if (idToken != null && System.currentTimeMillis() < idTokenUntil) return idToken;
        String refresh = vault.get(Vault.REFRESH);
        if (refresh == null) return null;
        try {
            JSONObject body = new JSONObject().put("grant_type", "refresh_token").put("refresh_token", refresh);
            Reply r = post("https://securetoken.googleapis.com/v1/token?key=" + apiKey, body, null);
            if (r.code != 200) {
                lastError = "token " + r.code;
                if (r.code == 400) listener.signedOut();
                return null;
            }
            JSONObject json = new JSONObject(r.text);
            String next = json.optString("refresh_token");
            if (!next.isEmpty() && !next.equals(refresh)) vault.set(Vault.REFRESH, next);
            idToken = json.getString("id_token");
            idTokenUntil = System.currentTimeMillis() + (json.optLong("expires_in", 3600) - 300) * 1000;
            return idToken;
        } catch (JSONException e) {
            return null;
        }
    }

    /** 그룹의 장소 목록 (Firestore 답 그대로). 못 읽으면 null */
    String places(String gid) {
        String token = token();
        if (token == null) return null;
        StringBuilder url = new StringBuilder("https://firestore.googleapis.com/v1/projects/" + projectId + "/databases/(default)/documents/groups/" + gid + "/places?pageSize=300");
        for (String f : new String[] { "name", "lat", "lng", "radius", "notify", "createdAt" }) url.append("&mask.fieldPaths=").append(f);
        Reply r = post(url.toString(), null, token);
        if (r.code == 401) idToken = null;
        return r.code == 200 ? r.text : null;
    }

    /** 그룹에 새로 생긴 기록(도착·한마디·SOS)을 시간 순서로. 못 읽으면 null */
    JSONArray eventsAfter(String gid, long after) {
        String token = token();
        if (token == null) return null;
        try {
            JSONObject field = new JSONObject().put("fieldPath", "at");
            JSONObject query = new JSONObject()
                .put("from", new JSONArray().put(new JSONObject().put("collectionId", "events")))
                .put("where", new JSONObject().put("fieldFilter", new JSONObject().put("field", field).put("op", "GREATER_THAN").put("value", new JSONObject().put("integerValue", String.valueOf(after)))))
                .put("orderBy", new JSONArray().put(new JSONObject().put("field", field).put("direction", "ASCENDING")))
                .put("limit", 10);
            Reply r = post("https://firestore.googleapis.com/v1/projects/" + projectId + "/databases/(default)/documents/groups/" + gid + ":runQuery", new JSONObject().put("structuredQuery", query), token);
            return r.code == 200 ? new JSONArray(r.text) : null;
        } catch (JSONException e) {
            return null;
        }
    }

    private static final class Reply {
        int code = 0;
        String text = "";
    }

    /** body 가 없으면 읽기(GET) */
    private static Reply post(String url, JSONObject body, String token) {
        Reply r = new Reply();
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(15_000);
            c.setReadTimeout(20_000);
            c.setDoOutput(body != null);
            c.setRequestProperty("Content-Type", "application/json");
            if (token != null) c.setRequestProperty("Authorization", "Bearer " + token);
            if (body != null) {
                try (OutputStream out = c.getOutputStream()) {
                    out.write(body.toString().getBytes(StandardCharsets.UTF_8));
                }
            }
            int code = c.getResponseCode();
            try (InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream()) {
                if (in != null) {
                    java.io.ByteArrayOutputStream buf = new java.io.ByteArrayOutputStream();
                    byte[] part = new byte[4096];
                    for (int n; (n = in.read(part)) > 0; ) buf.write(part, 0, n);
                    r.text = buf.toString("UTF-8");
                }
            }
            r.code = code;
        } catch (java.io.IOException e) {
            r.code = 0;
        } finally {
            if (c != null) c.disconnect();
        }
        return r;
    }
}
