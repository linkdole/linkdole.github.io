package kr.linkdole.kkiri.tracker;

import android.content.Context;
import android.content.SharedPreferences;

/** 앱 전용 보관함: 설정, 마지막 상태, 아직 못 보낸 것, 로그인 열쇠 */
final class Vault {
    static final String CONFIG = "config", STATE = "state", QUEUE = "queue", REFRESH = "refresh";
    private final SharedPreferences prefs;

    Vault(Context c) {
        prefs = c.getApplicationContext().getSharedPreferences("kkiri.tracker", Context.MODE_PRIVATE);
    }

    String get(String key) {
        return prefs.getString(key, null);
    }

    void set(String key, String value) {
        if (value == null) prefs.edit().remove(key).apply();
        else prefs.edit().putString(key, value).apply();
    }
}
