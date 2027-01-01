#!/bin/bash
# 가상 안드로이드: 폰을 껐다 켠 뒤 앱을 열지 않아도 위치 공유가 이어지는지
APK=$1; OUT=$2; F=$RUNNER_TEMP/family.json; T="python3 tests/device/family.py $F"; B=kr.linkdole.kkiri; fail=0
adb install -g "$APK"
adb shell am start -n $B/.MainActivity; sleep 30; adb exec-out screencap -p > "$OUT/android-first.png"; adb shell input keyevent HOME; sleep 2
for p in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION ACCESS_BACKGROUND_LOCATION POST_NOTIFICATIONS; do adb shell pm grant $B android.permission.$p; done
tests/device/live-android.sh "$OUT" || fail=1
[ "$ONLY_LIVE" = true ] && exit $fail
$T make || exit 1
trap "$T clean" EXIT
$T config | python3 -c "
import json,sys; from xml.sax.saxutils import escape
c=json.load(sys.stdin); r=c.pop('refreshToken')
print('<?xml version=\"1.0\" encoding=\"utf-8\" standalone=\"yes\" ?><map><string name=\"config\">'+escape(json.dumps(c,ensure_ascii=False))+'</string><string name=\"refresh\">'+escape(r)+'</string></map>')" > "$RUNNER_TEMP/p.xml"
adb root; sleep 3; adb wait-for-device
adb shell 'kill $(pidof kr.linkdole.kkiri)'; sleep 1
adb push "$RUNNER_TEMP/p.xml" /data/local/tmp/p.xml; adb shell chmod 644 /data/local/tmp/p.xml
adb shell "D=/data/data/$B; mkdir -p \$D/shared_prefs; cp /data/local/tmp/p.xml \$D/shared_prefs/kkiri.tracker.xml; chown -R \$(stat -c %u:%g \$D) \$D/shared_prefs; chmod 771 \$D/shared_prefs; chmod 660 \$D/shared_prefs/kkiri.tracker.xml; restorecon -R \$D/shared_prefs; ls -l \$D/shared_prefs; sync"
echo "── 폰을 껐다 켠다"; adb reboot; sleep 20; adb wait-for-device
for _ in $(seq 60); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 3; done
at() { adb emu geo fix 126.5312 "$1" >/dev/null </dev/null; }
stay() { for _ in $(seq "$2"); do at "$1"; sleep 2; done; }
walk() { python3 -c "
a,b,n=$1,$2,$3
print('\n'.join('%.6f'%(a+(b-a)*i/n) for i in range(n+1)))" | while read -r x; do at "$x"; k=$((1-k)); adb emu sensor set acceleration $((k*4)):$((9-k*3)):$((k*2)) >/dev/null </dev/null; sleep 1; done; adb emu sensor set acceleration 0:9.8:0 >/dev/null; }
(stay 33.4996 120) & $T wait home 230 || { adb logcat -d -s kkiri AndroidRuntime | tail -40; exit 1; }; wait
adb shell dumpsys activity services $B | grep -E "ServiceRecord|isForeground" | head
(stay 33.4996 150) & $T wait rest 330 || fail=1; wait
echo "── 북쪽으로 약 2km 이동"; (walk 33.4996 33.5176 220; stay 33.5176 60) & $T wait left 540 || fail=1; $T wait son 240 || fail=1; wait
echo "── 집으로 돌아옴"; (walk 33.5176 33.4996 220; stay 33.4996 20) & $T wait back 540 || fail=1; wait
echo "── 다른 가족이 한마디와 SOS 를 보냄"; $T talk; sleep 85
adb shell dumpsys notification --noredact > "$OUT/notes.txt"; for w in '저녁 뭐 먹어' '긴급 호출'; do grep -q "$w" "$OUT/notes.txt" && echo "통과 알림: $w" || { echo "실패 알림: $w"; fail=1; }; done
adb shell cmd statusbar expand-notifications; sleep 3; adb exec-out screencap -p > "$OUT/android-note.png"
adb shell dumpsys location | grep -iE 'kkiri|stationary|last location' | head -20; adb logcat -d -s kkiri | tail -40
exit $fail
