#!/bin/bash
# 저절로 업데이트: 낮은 버전(0.1)으로 만든 앱이 웹의 새 화면을 받아 바뀌는지, 망가진 화면이면 되돌아오는지
ID=$1; OUT=$2; B=kr.linkdole.kkiri; fail=0
for _ in $(seq 24); do curl -fsS -o /dev/null https://linkdole.github.io/kkiri/live.json && break; sleep 5; done # 시험 컴퓨터의 인터넷이 늦게 붙는 때가 있다
V=$(curl -fsS "https://linkdole.github.io/kkiri/live.json?$RANDOM" | python3 -c "import json,sys;print(json.load(sys.stdin)['version'])"); echo "── 저절로 업데이트: 0.1 → $V"
logs() { xcrun simctl spawn $ID log show --last 12m --predicate 'eventMessage CONTAINS "[kkiri] 새 화면"' --style compact; }
seen() { for _ in $(seq "$2"); do logs | grep -q "$1" && { echo "통과 $3"; return; }; sleep 5; done; echo "실패 $3"; logs | tail; fail=1; }
xcrun simctl launch $ID $B; seen "$V 받음" 40 "받기"; logs | grep 받음
xcrun simctl launch $ID com.apple.Preferences; sleep 50; xcrun simctl launch $ID $B
seen "$V 확인" 8 "다시 볼 때 바뀜"; sleep 2; xcrun simctl io $ID screenshot "$OUT/ios-live.png"
xcrun simctl terminate $ID $B; sleep 2; xcrun simctl launch $ID $B; sleep 12; xcrun simctl io $ID screenshot "$OUT/ios-live-cold.png"
xcrun simctl terminate $ID $B; D="$(xcrun simctl get_app_container $ID $B data)/Library/NoCloud/ionic_built_snapshots/live-$V"; ls "$D" | head -4; echo "<html></html>" > "$D/index.html"
SIMCTL_CHILD_KKIRI_LIVE_TRIAL=$V xcrun simctl launch $ID $B; seen "$V 이 열리지 않아 되돌린다" 12 "망가진 화면 되돌리기"; sleep 6; xcrun simctl io $ID screenshot "$OUT/ios-live-back.png"
xcrun simctl terminate $ID $B; exit $fail

