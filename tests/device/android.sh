#!/bin/bash
# 가상 안드로이드: 앱을 한 번도 열지 않고 '폰을 켠 직후' 신호만으로 위치 공유가 이어지는지
APK=$1; OUT=$2; F=$RUNNER_TEMP/family.json; T="python3 tests/device/family.py $F"; B=kr.linkdole.gyeot; fail=0
adb install -g "$APK"
adb shell am start -n $B/.MainActivity; sleep 30; adb exec-out screencap -p > "$OUT/android-first.png"; adb shell am force-stop $B
for p in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION ACCESS_BACKGROUND_LOCATION POST_NOTIFICATIONS; do adb shell pm grant $B android.permission.$p; done
$T make || exit 1
trap "$T clean" EXIT
$T config | python3 -c "
import json,sys; from xml.sax.saxutils import escape
c=json.load(sys.stdin); r=c.pop('refreshToken')
print('<?xml version=\"1.0\" encoding=\"utf-8\" standalone=\"yes\" ?><map><string name=\"config\">'+escape(json.dumps(c,ensure_ascii=False))+'</string><string name=\"refresh\">'+escape(r)+'</string></map>')" > "$RUNNER_TEMP/p.xml"
adb push "$RUNNER_TEMP/p.xml" /data/local/tmp/p.xml; adb shell chmod 644 /data/local/tmp/p.xml
adb shell run-as $B mkdir -p shared_prefs; adb shell run-as $B cp /data/local/tmp/p.xml shared_prefs/gyeot.tracker.xml
adb root; sleep 3; adb wait-for-device
at() { adb emu geo fix 126.5312 "$1" >/dev/null; }
stay() { for _ in $(seq "$2"); do at "$1"; sleep 2; done; }
walk() { python3 -c "
a,b,n=$1,$2,$3
print('\n'.join('%.6f'%(a+(b-a)*i/n) for i in range(n+1)))" | while read -r x; do at "$x"; sleep 2; done; }
at 33.4996
adb shell am broadcast -a android.intent.action.BOOT_COMPLETED -f 32 -n $B/$B.tracker.BootReceiver
(stay 33.4996 60) & $T wait home 110 || fail=1; wait
adb shell dumpsys activity services $B | grep -E "ServiceRecord|isForeground" | head
(stay 33.4996 150) & $T wait rest 330 || fail=1; wait
echo "── 북쪽으로 약 2km 이동"; (walk 33.4996 33.5176 110; stay 33.5176 20) & $T wait left 330 || fail=1; wait
echo "── 집으로 돌아옴"; (walk 33.5176 33.4996 110; stay 33.4996 20) & $T wait back 330 || fail=1; wait
adb shell cmd statusbar expand-notifications; sleep 3; adb exec-out screencap -p > "$OUT/android-note.png"
adb logcat -d -s gyeot AndroidRuntime | tail -40
exit $fail
