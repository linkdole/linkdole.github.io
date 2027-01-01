#!/bin/bash
# 가상 아이폰: 앱을 닫아 둔 채 움직여도 위치·출발·도착이 올라오는지
APP=$1; OUT=$2; F=$RUNNER_TEMP/family.json; T="python3 tests/device/family.py $F"; B=kr.linkdole.kkiri; fail=0
ID=$(xcrun simctl list devices available -j | python3 -c "import json,sys;d=json.load(sys.stdin)['devices'];c=[x for k in sorted(d) if 'iOS' in k for x in d[k] if 'Pro Max' in x['name']];print(c[-1]['udid'])")
xcrun simctl boot $ID; xcrun simctl bootstatus $ID -b >/dev/null
xcrun simctl install $ID "$APP"
xcrun simctl launch $ID $B; sleep 25; xcrun simctl io $ID screenshot "$OUT/ios-first.png"; xcrun simctl terminate $ID $B
tests/device/live-ios.sh $ID "$OUT" || fail=1
[ "$ONLY_LIVE" = true ] && exit $fail
xcrun simctl privacy $ID grant location-always $B
$T make || exit 1
trap "$T clean" EXIT
xcrun simctl location $ID set 33.4996,126.5312
SIMCTL_CHILD_GYEOT_TEST="$($T config)" xcrun simctl launch $ID $B
logs() { xcrun simctl spawn $ID log show --last 40m --predicate 'eventMessage CONTAINS "[kkiri]"' --style compact | tail -40; }
$T wait home 240 || {  # 가상 기기가 위치를 안 주는 때가 있어 한 번만 다시 켠다. 그래도 안 되면 화면을 남긴다
  xcrun simctl io $ID screenshot "$OUT/ios-first.png"; logs; echo "── 다시 켜 본다"
  xcrun simctl terminate $ID $B; xcrun simctl location $ID set 33.4997,126.5313
  SIMCTL_CHILD_GYEOT_TEST="$($T config)" xcrun simctl launch $ID $B
  $T wait home 240 || { logs; exit 1; }
}
echo "── 다른 앱을 연다 (끼리는 뒤로)"; xcrun simctl launch $ID com.apple.Preferences
$T wait rest 330 || fail=1
echo "── 북쪽으로 약 2km 이동"; xcrun simctl location $ID start --speed=12 --interval=2 33.4996,126.5312 33.5090,126.5312 33.5176,126.5312
$T wait left 330 || fail=1
$T wait son 300 || fail=1
echo "── 집으로 돌아옴"; xcrun simctl location $ID start --speed=12 --interval=2 33.5176,126.5312 33.5090,126.5312 33.4996,126.5312
$T wait back 330 || fail=1
echo "── 앱을 완전히 닫고 이동 (iOS 가 다시 켜 주는지, 참고용)"; sleep 200; $T show
xcrun simctl terminate $ID $B; sleep 5
xcrun simctl location $ID start --speed=20 --interval=2 33.4996,126.5312 33.5260,126.5312; sleep 200; $T show
xcrun simctl spawn $ID launchctl list | grep -i kkiri || echo "다시 켜지지 않음"
logs
exit $fail
