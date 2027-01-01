#!/bin/bash
# 에뮬레이터에서 앱을 켜고, 주변 이름 읽기와 카메라까지 눌러 본다. (디버그 빌드는 웹 화면에 바로 연결할 수 있다)
P=com.linkdole.ansimcheck; mkdir -p shots; pip install -q websocket-client
adb shell settings put global hide_error_dialogs 1
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
shot() { adb exec-out screencap -p > "shots/$1.png"; }
open_app() { adb shell am force-stop $P; adb shell cmd locale set-app-locales $P --locales $1; adb shell am start -W -n $P/.MainActivity; sleep 10
  adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof $P | tr -d '\r'); }
js() { python3 scripts/webview.py "$1" | tee -a shots/result.txt; }
press() { js "(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.innerText.trim().startsWith('$1'));b?.click();return '누르기 $1: '+!!b})()"; }
adb shell svc wifi enable; adb shell cmd bluetooth_manager enable; adb shell settings put secure location_mode 3; adb logcat -c
open_app ko; shot 1-home
js "document.querySelectorAll('nav button')[1].click()"; sleep 1; press '주변 이름'; sleep 4; shot 2-permission
for A in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION BLUETOOTH_SCAN CAMERA; do adb shell pm grant $P android.permission.$A; done
open_app ko; js "document.querySelectorAll('nav button')[1].click()"; sleep 1; press '주변 이름'; sleep 11; shot 3-scan; js "document.querySelector('section').innerText"
adb shell cmd wifi list-scan-results | head -5 | tee -a shots/result.txt
js "document.querySelectorAll('nav button')[2].click()"; sleep 1; press '카메라 켜기'; sleep 7; shot 4-camera
js "(()=>{const v=document.querySelector('video'),t=v.srcObject?.getVideoTracks()[0];return JSON.stringify({w:v.videoWidth,state:t?.readyState,torch:t?.getCapabilities().torch,facing:t?.getSettings().facingMode})})()"
press '플래시'; sleep 2; shot 5-torch
adb shell input keyevent BACK; sleep 2; shot 6-back; js "document.querySelector('nav [aria-current]').innerText"
open_app ja; shot 7-ja
# 전화 단추가 전화 앱을 여는지 (걸지는 않는다)
press 'あやしい物'; sleep 1; js "document.querySelector('[role=dialog] a[href=\"tel:112\"]').click()"; sleep 4; shot 8-dial
adb shell dumpsys activity activities | grep -m3 -E "topResumedActivity|ResumedActivity" | tee -a shots/result.txt
# 휴대폰 글씨를 크게 쓰는 분
adb shell settings put system font_scale 1.3; open_app ko; shot 9-big-home; js "document.querySelectorAll('nav button')[1].click()"; sleep 1; shot 9-big-net
js "document.querySelectorAll('nav button')[3].click()"; sleep 1; shot 9-big-list
adb shell dumpsys package $P | grep -E "android.permission|targetSdk|versionName" | sort -u | tee -a shots/result.txt
adb shell dumpsys activity exit-info $P > shots/exit.txt; adb logcat -b crash -d > shots/crash.txt
adb logcat -d | grep -E "AndroidRuntime|Capacitor|chromium" | grep -vE "[DI] AndroidRuntime|Loading app|Handling local|Registering" | tail -80 > shots/log.txt
exit 0
