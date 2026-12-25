package kr.linkdole.gyeot.tracker;

import org.mozilla.javascript.Context;
import org.mozilla.javascript.Function;
import org.mozilla.javascript.Scriptable;

/** 아이폰과 함께 쓰는 위치 판단 코드(gyeot-brain.js)를 돌린다. 한 스레드에서만 부른다. */
final class Brain {
    private final Scriptable scope;
    private final Function fn;

    Brain(String code) {
        Context cx = enter();
        try {
            scope = cx.initStandardObjects();
            cx.evaluateString(scope, code, "gyeot-brain.js", 1, null);
            fn = (Function) scope.get("gyeotBrain", scope);
        } finally {
            Context.exit();
        }
    }

    String run(String input) {
        Context cx = enter();
        try {
            return Context.toString(fn.call(cx, scope, scope, new Object[] { input }));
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
