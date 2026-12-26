# 안심체크 3분

숙소·화장실에서 눈으로 놓치기 쉬운 곳을 함께 찾는 보조 점검 앱입니다.
React + Vite + Tailwind CSS 4 + Lucide.

## 실행

    npm install
    npm run dev       # 개발 화면
    npm run build:web # dist-web/ 폴더에 웹 배포 파일 생성

카메라는 `https://` 주소나 `localhost`에서만 켜집니다. 휴대폰에서 시험하려면 https 주소에 올려야 합니다.

## 전문가 사진 바꾸기

`public/expert-mascot.png`를 다른 그림으로 바꾸면 됩니다. 파일이 없으면 기본 일러스트가 보입니다. 코드는 고치지 않아도 됩니다. (권장 720×859px, 배경 투명)

## 구조

    src/platform/   기기와 닿는 부분 (카메라·플래시, 주변 기기 스캔, 자기장, 진동, 저장)
    src/hooks/      화면이 쓰는 상태와 동작
    src/screens/    탭 4개 화면
    src/components/ 공용 조각과 일러스트
    src/data/       점검 13곳 문구

## 스토어용 앱 (Capacitor 9)

- 앱 식별자 `com.linkdole.ansimcheck` (스토어에 처음 올린 뒤에는 바꿀 수 없음)
- `npm run build` = 스토어판(`dist/`): 자기장 화면과 웹 전용 파일이 빠지고 글꼴이 안에 들어갑니다. `npm run build:web` = 웹판(`dist-web/`).
- `npm run sync`로 `android/`, `ios/`에 넣습니다. 코드는 `linkdole.github.io` 저장소의 `ansim-app` 가지에 있고, 올리면 깃허브가 두 앱을 만들어 화면을 찍습니다(서명 없음).
- 서명과 업로드는 `linkcleaning/ddong-korea`의 `ios-apps/`, `android-apps/`에서 합니다. 소개 글과 화면 사진은 `store/`.
- 주변 이름 읽기: `native/nearby-names`(직접 만든 플러그인) → `src/platform/nativeScanner.js`. 안드로이드는 Wi-Fi와 블루투스, 아이폰은 블루투스만 읽습니다(애플이 Wi-Fi 목록을 주지 않음).
- 문구를 고치면 `python3 native/make_font.py <PretendardJPVariable.woff2>`로 글꼴을 다시 만듭니다.
- 플래시는 카메라가 `torch`를 지원할 때만 켜집니다. 깜빡임은 광과민 위험을 줄이려고 초당 약 1.7회로 제한했습니다.

## 한국어·일본어

문구는 `src/i18n.js`에 있습니다. 휴대폰 언어가 일본어면 일본어로 열리고, 주소 뒤 `?lang=ko` / `?lang=ja`로 고를 수 있습니다. 일본에 공유할 주소는 `/ja/`입니다. 신고 번호는 한국어 112, 일본어 110으로 나옵니다.
