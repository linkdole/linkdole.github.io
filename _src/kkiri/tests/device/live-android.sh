#!/bin/bash
# 저절로 업데이트: 낮은 버전(0.1)으로 만든 앱이 웹의 새 화면을 받아 바뀌는지, 망가진 화면이면 되돌아오는지
OUT=$1; B=kr.linkdole.kkiri; fail=0; D=/data/data/$B
for _ in $(seq 24); do curl -fsS -o /dev/null https://linkdole.github.io/kkiri/live.json && break; sleep 5; done # 시험 컴퓨터의 인터넷이 늦게 붙는 때가 있다
V=$(curl -fsS "https://linkdole.github.io/kkiri/live.json?$RANDOM" | python3 -c "import json,sys;print(json.load(sys.stdin)['version'])"); echo "── 저절로 업데이트: 0.1 → $V"
seen() { for _ in $(seq "$2"); do adb logcat -d -s kkiri | grep -q "$1" && { echo "통과 $3"; return; }; sleep 5; done; echo "실패 $3"; adb logcat -d -s kkiri Capacitor/Console | tail -30; fail=1; }
shot() { adb exec-out screencap -p > "$OUT/$1.png"; }
adb root; sleep 3; adb wait-for-device
adb shell am start -n $B/.MainActivity; seen "$V 받음" 40 "받기"; adb logcat -d -s kkiri | grep 받음
adb shell input keyevent HOME; sleep 22; adb shell am start -n $B/.MainActivity
seen "$V 확인" 8 "다시 볼 때 바뀜"; sleep 2; shot android-live
adb shell am force-stop $B; sleep 2; adb shell am start -n $B/.MainActivity; sleep 12; shot android-live-cold
adb shell am force-stop $B; adb shell "ls $D/files/live-$V | head -4; echo '<html></html>' > $D/files/live-$V/index.html; F=$D/shared_prefs/kkiri.live.xml; sed 's#</map>#<string name=\"trial\">$V</string></map>#' \$F > /data/local/tmp/t; cat /data/local/tmp/t > \$F; cat \$F"
adb shell am start -n $B/.MainActivity; seen "$V 이 열리지 않아 되돌린다" 12 "망가진 화면 되돌리기"; sleep 6; shot android-live-back
adb shell input keyevent HOME; exit $fail
