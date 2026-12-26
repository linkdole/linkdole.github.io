# 안심체크 3분

숙소·화장실에서 눈으로 놓치기 쉬운 곳을 함께 찾는 보조 점검 앱입니다.
React + Vite + Tailwind CSS 4 + Lucide.

## 실행

    npm install
    npm run dev       # 개발 화면
    npm run build     # dist/ 폴더에 배포 파일 생성

카메라는 `https://` 주소나 `localhost`에서만 켜집니다. 휴대폰에서 시험하려면 https 주소에 올려야 합니다.

## 전문가 사진 바꾸기

`public/expert-mascot.png`를 다른 그림으로 바꾸면 됩니다. 파일이 없으면 기본 일러스트가 보입니다. 코드는 고치지 않아도 됩니다. (권장 720×859px, 배경 투명)

## 구조

    src/platform/   기기와 닿는 부분 (카메라·플래시, 주변 기기 스캔, 자기장, 진동, 저장)
    src/hooks/      화면이 쓰는 상태와 동작
    src/screens/    탭 4개 화면
    src/components/ 공용 조각과 일러스트
    src/data/       점검 13곳 문구

## 안드로이드·iOS 앱으로 묶기 (Capacitor 8)

    npm install -D @capacitor/cli@8
    npm install @capacitor/android@8 @capacitor/ios@8 @donovandb/capacitor-magnetometer
    npm run build
    npx cap add android && npx cap add ios
    npx cap sync

`capacitor.config.json`의 `appId`는 임시값입니다. 스토어에 올린 뒤에는 바꿀 수 없으니 먼저 정하세요.

권한:

- 안드로이드 `AndroidManifest.xml`: `<uses-permission android:name="android.permission.CAMERA" />`, `<uses-permission android:name="android.permission.VIBRATE" />`
- iOS `Info.plist`: `NSCameraUsageDescription`에 "렌즈 반사를 눈으로 확인하기 위해 카메라를 사용합니다. 영상은 저장하지 않습니다."

주변 Wi-Fi·블루투스 읽기 (1단계):

- `src/platform/nearbyScan.js`에 연결 자리만 있습니다. 앱에서 `registerScanner({ wifi, bluetooth })`로 등록하면 1단계 화면에 읽어 오기 버튼이 나타납니다. 등록하지 않으면 직접 확인하는 안내만 보입니다.
- 안드로이드는 Wi-Fi와 블루투스 둘 다 가능합니다. 위치·근처 기기 권한이 필요합니다.
- 아이폰은 애플이 주변 Wi-Fi 목록을 앱에 주지 않습니다. 블루투스만 등록하세요.
- 의심 이름 목록은 `src/data/deviceNames.js`에 있습니다.

실제 기기에서 확인할 것:

- 자기장 플러그인은 연결 코드만 맞춰 두었고 실제 기기에서는 시험하지 않았습니다.
- 아이폰의 원시 자기장 값은 보정되지 않아 폰을 돌리기만 해도 수치가 바뀔 수 있습니다. 필요하면 `src/hooks/useMagnetometer.js`의 `WARN_DELTA`, `DANGER_DELTA`를 조정하세요.
- 플래시는 카메라가 `torch`를 지원할 때만 켜집니다. 지원하지 않으면 안내 문구가 나옵니다.
- 깜빡임은 광과민 위험을 줄이려고 초당 약 1.7회로 제한했습니다.

## 한국어·일본어

문구는 `src/i18n.js`에 있습니다. 휴대폰 언어가 일본어면 일본어로 열리고, 주소 뒤 `?lang=ko` / `?lang=ja`로 고를 수 있습니다. 일본에 공유할 주소는 `/ja/`입니다. 신고 번호는 한국어 112, 일본어 110으로 나옵니다.
