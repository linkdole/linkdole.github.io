package kr.linkdole.kkiri.tracker;

import org.mozilla.javascript.Context;
import org.mozilla.javascript.Function;
import org.mozilla.javascript.Scriptable;

/** 아이폰과 함께 쓰는 위치 판단 코드(kkiri-brain.js)를 돌린다. 한 스레드에서만 부른다. */
final class Brain {
    private final Scriptable scope;
    private final Function fn, places;

    Brain(String code) {
        Context cx = enter();
        try {
            scope = cx.initStandardObjects();
            cx.evaluateString(scope, code, "kkiri-brain.js", 1, null);
            fn = (Function) scope.get("kkiriBrain", scope);
            places = (Function) scope.get("kkiriPlaces", scope);
        } finally {
            Context.exit();
        }
    }

    String run(String input) {
        return call(fn, input);
    }

    /** Firestore 가 준 장소 목록 → 판단에 쓰는 모양. 못 읽으면 "null" */
    String places(String reply) {
        return call(places, reply);
    }

    private String call(Function f, String input) {
        Context cx = enter();
        try {
            return Context.toString(f.call(cx, scope, scope, new Object[] { input }));
        } finally {
            Context.exit();
        }
    }

    private static Context enter() {
        Context cx = Context.enter();
        cx.setOptimizationLevel(-1); // 안드로이드에서는 해석 방식으로만 돈다
        cx.setLanguageVersion(Context.VERSION_ES6);
        return cx;
    }
}
