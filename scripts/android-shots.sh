#!/bin/bash
# 에뮬레이터에서 앱을 켜고, 주변 이름 읽기와 카메라까지 눌러 본다.
P=com.linkdole.ansimcheck; mkdir -p shots
adb shell settings put global hide_error_dialogs 1; adb shell am force-stop com.google.android.apps.nexuslauncher; sleep 20; adb shell input keyevent BACK
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
shot() { adb exec-out screencap -p > "shots/$1.png"; }
# 화면에 보이는 글자로 단추를 찾아 누른다
press() {
  adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml > shots/u.xml
  XY=$(python3 - "$1" <<'PY'
import re,sys
s=open('shots/u.xml',encoding='utf-8').read()
for m in re.finditer(r'<node [^>]*>',s):
    n=m.group(0)
    if re.search(r'(text|content-desc)="[^"]*('+sys.argv[1]+')',n):
        a=list(map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]',n).groups())); print((a[0]+a[2])//2,(a[1]+a[3])//2); break
PY
)
  echo "누르기 $1 -> $XY"; [ -n "$XY" ] && adb shell input tap $XY
}
adb shell cmd locale set-app-locales $P --locales ko
adb logcat -c; adb shell settings put secure location_mode 3; adb shell svc wifi enable; adb shell cmd bluetooth_manager enable
adb shell am start -W -n $P/.MainActivity; sleep 15; shot 1-home
press 'Wait'; sleep 2; press 'Wi-Fi 확인'; sleep 3; press '주변 이름 읽어'; sleep 4; shot 2-permission
# 권한 창이 뜨는 것까지 봤으면, 시험용으로 권한을 허용하고 다시 켠다
adb shell am force-stop $P
for A in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION BLUETOOTH_SCAN CAMERA; do adb shell pm grant $P android.permission.$A; done
sleep 5
adb shell am start -W -n $P/.MainActivity; sleep 8; press 'Wi-Fi 확인'; sleep 3; press '주변 이름 읽어'
sleep 10; shot 3-scan
press '주변 이름 읽어'; sleep 11; shot 4-scan2; adb shell dumpsys activity exit-info $P > shots/exit.txt
press '렌즈 찾기'; sleep 3; press '카메라 켜기'; sleep 4; press 'While using|앱 사용 중|허용'; sleep 6; shot 5-camera
press '플래시'; sleep 2; shot 6-torch
adb shell input keyevent BACK; sleep 2; shot 7-back
adb shell cmd locale set-app-locales $P --locales ja; adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity; sleep 8; shot 8-ja
adb shell dumpsys activity exit-info $P >> shots/exit.txt; adb logcat -b crash -d > shots/crash.txt; adb logcat -d | grep -E 'ansimcheck' | tail -150 > shots/app.txt
adb logcat -d | grep -E "AndroidRuntime|Capacitor|chromium|NearbyNames" | grep -vE "D AndroidRuntime|I AndroidRuntime|nativeloader|Loading app|Handling local|Registering" | tail -60 > shots/log.txt; cat shots/log.txt | tail -30; rm -f shots/u.xml
