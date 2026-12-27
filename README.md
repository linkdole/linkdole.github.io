# 끼리 - 가족 위치 공유 (v6.0)

React + Vite + Tailwind CSS + Firebase Firestore + Leaflet(OpenStreetMap).
Firebase 키를 넣기 전에는 **체험 모드**(가상 가족, 새로고침하면 초기화)로 열립니다.

## v6에서 바뀐 것

- 이름 `끼리(Kkiri)`. 주소 `/kkiri/`, 앱 번호 `kr.linkdole.kkiri`. Firebase 프로젝트 번호(`gyeot-ecb4e`)는 바꿀 수 없어 그대로 씁니다
- 아이콘: `public/icon.png`(512) 와 `scripts/icon-1024.png`(1024), 첫 화면 로고는 `public/logo.webp`
- 계산은 모두 `src/services/insights.js`: 하루 기록(머묾·이동), 최근 7일 이동, 도착 예정, 같이 있음, 집 둘레 탐험률
- 도착 예정은 직선거리 × 1.3 과 지금 속도로 어림합니다. 길찾기 서버에 위치를 보내지 않습니다
- 주소는 `src/services/address.js`(Nominatim). 상세 창이나 이력을 열었을 때 그 좌표만 보냅니다
- 이동 경로 보관 365일 (`TRACK_KEEP_DAYS`)

## v4에서 바뀐 것

- 지도: 우리 색으로 칠한 벡터 지도(OpenFreeMap, 무료·키 없음), 낮·밤 전환. 색은 `src/mapStyle.js` 의 `PALETTE`
- 큰 동네 이름, 얼굴 사진 마커, 부드러운 이동, 바라보는 방향, 겹친 가족 펼치기
- 떠 있는 메뉴, 작은 가족 카드, 가족 상세 창(길찾기·오늘 이동·스티커), 다녀온 동네 순위
- 앱 아이콘: `public/icon.png` 한 장(정사각형 512x512 PNG). 파비콘·홈 화면·알림·앱 안 로고가 모두 이 파일을 쓴다. 연결은 `index.html` 과 `public/manifest.json`
- 이모티콘: Microsoft Fluent Emoji 3D(무료, MIT). 그림은 `public/emoji`, 목록은 `src/emoji.js`
- 지도 종류: 설정 → 지도 모양의 `일반 지도 / 위성 지도`. 위성은 EOX Sentinel-2(무료·키 없음, 비상업용, 한 점이 10m)이고,
  `.env` 의 `VITE_VWORLD_KEY` 에 브이월드 무료 키를 넣으면 국내는 선명한 사진으로 바뀝니다. 유료 앱으로 팔 때는 EOX 사용 조건을 다시 확인하세요
- WebGL 을 못 쓰는 기기에서는 기본 OpenStreetMap 그림 지도로 자동 전환

## v3에서 추가된 것

- 멤버를 누르면 오늘 발자취가 선으로 표시, 다녀온 동네(육각형 칸) 색칠
- 장소별 체류 시간, 장소마다 사진·이모지·메모를 남기는 추억 앨범
- 도착·출발 토스트와 알림 기록, 한 번 묻고 보내는 SOS(정해 둔 번호로 전화)
- 빠른 한마디 4종 (문구는 `src/config.js` 의 `QUICK_MESSAGES`)
- 체험 모드: 설정의 `체험해 보기` 로 알림을 받아 볼 수 있고, 초대 코드 `JEJU22` 로 두 번째 가족에 들어갈 수 있음

## 1. 바로 실행

```bash
npm install
npm run dev
```

## 2. Firebase 연결 (한 번만)

1. https://console.firebase.google.com 에서 프로젝트 만들기
2. **Authentication > 로그인 방법 > 익명** 켜기
3. **Firestore Database > 데이터베이스 만들기** (프로덕션 모드, 위치 `asia-northeast3` 서울)
4. **Firestore > 규칙** 탭에 `firestore.rules` 내용을 전부 붙여 넣고 **게시**
   - 이 규칙이 그룹끼리 자료가 섞이거나 새는 것을 막습니다. 빼먹지 마세요.
5. **프로젝트 설정 > 내 앱 > 웹(</>)** 으로 앱을 등록하면 나오는 값 6개를 `.env` 에 입력

```bash
cp .env.example .env    # 그다음 .env 를 열어 값 채우기
```

`.env` 대신 `src/firebase.js` 위쪽의 `''` 안에 직접 넣어도 됩니다. 넣은 뒤 `npm run dev` 를 다시 실행하세요.

## 3. 웹에 올리기

`npm run build` 후 `dist` 폴더를 올립니다. 위치 기능은 **https 주소**에서만 동작합니다(localhost 는 예외).

## 4. 폴더 구조

```
src/
  firebase.js                 Firebase 키
  config.js                   속도 기준, 업로드 간격, 색, 버전
  services/
    locationService.js        위치 추적 (웹 / Capacitor 교체 지점)
    tracker.js                위치 → 상태 → 도착·출발 → 그룹별 저장
    motion.js                 속도(km/h)와 정지·걷기·차량 판정
    geofence.js               장소 도착·출발, 체류 판정
    hexGrid.js                다녀온 동네 칸 계산
    imageService.js           사진 줄이기
    eventText.js              알림 문구
    batteryService.js         배터리
    notifyService.js          폰 알림
    placeSearch.js            장소 검색 (Nominatim)
    store/firestoreStore.js   Firestore 읽기·쓰기 전부
    store/demoStore.js        체험 모드
  screens/  components/  hooks/
firestore.rules               보안 규칙
```

## 5. Firestore 자료 구조

```
groups/{groupId}                   이름, 방장, 초대 코드
  /members/{uid}                   닉네임, 색, 이모지, 공유 여부
  /locations/{uid}                 현재 위치, 속도, 상태, 배터리
  /places/{placeId}                장소 (개수 제한 없음)
  /events/{eventId}                도착·출발·한마디·SOS 기록
  /memories/{id}                   장소 추억 (줄인 사진 또는 이모지 + 메모)
  /visited/{uid}                   다녀온 동네 칸, 밤마다 잔 곳
  /sos/{uid}                       진행 중인 SOS (해제하면 삭제)
  /tracks/{uid_날짜_시}             이동 경로 (1시간에 문서 1개)
inviteCodes/{code}                 코드 → groupId (위치 정보 없음)
users/{uid}/groups/{groupId}       그룹 전환 메뉴용 내 목록 (위치 정보 없음)
```

## 6. 아이폰·안드로이드 앱

앱을 닫아도 위치를 올리는 일은 웹 화면이 아니라 `native/tracker` 가 혼자 합니다.

| 파일 | 하는 일 |
|---|---|
| `src/native/brain.js` | 이동 상태, 도착·출발, 언제 올릴지, 언제 쉴지 판단. 두 폰이 같은 파일을 씀 |
| `native/tracker/ios` | 아이폰 (Swift). 3분 넘게 제자리면 GPS 를 끄고 100m 벗어날 때 iOS 가 깨움 |
| `native/tracker/android` | 안드로이드 (Java). 알림을 띄운 채 계속 돌고, 폰을 껐다 켜도 이어짐 |
| `src/native/bridge.js` | 화면이 그룹·장소 목록을 네이티브에 알려 주는 곳 |
| `src/components/AlwaysGuide.jsx` | '항상 허용' 안내 |

`src/native/brain.js` 를 고친 뒤에는 `npm run build:brain`, 아이콘을 바꾼 뒤에는 `python3 scripts/app_icons.py` 를 실행하세요.
`kkiri-app` 가지에 올리면 GitHub 가 가상 아이폰·안드로이드에서 앱을 닫은 채 집을 나갔다 오는 시험(`tests/device`)을 합니다.

- 아이폰에서 위치를 '앱을 사용하는 동안'으로 두면 뒤에서 멈출 수 있습니다. '항상'이어야 합니다.
- 멈춰 있는 동안에는 위치를 다시 올리지 않으므로 `locations` 문서의 `rest` 가 true 이면 12시간까지 끊긴 것으로 보지 않습니다.
- 앱이 닫혀 있을 때의 알림: 안드로이드는 1분마다 새 소식을 읽어 띄웁니다(`Inbox.java`). 아이폰은 푸시 서버가 있어야 해서 아직 없습니다.
- 앱스토어·플레이에 공개 출시하면 위치정보법상 신고 대상인지 먼저 확인하세요. [확인 필요]

## 7. 웹 버전의 한계

- 화면이 꺼지거나 다른 앱으로 넘어가면 위치가 멈춥니다. 설정의 `화면 켜 두기` 로 임시 대응합니다.
- 도착·출발도 그 사람의 앱이 켜져 있을 때만 판정됩니다.
- **SOS 도 같은 한계가 있습니다.** 앱을 열어 둔 가족에게만 바로 뜨고, 112·119 에 신고되지 않습니다. 화면에도 이 안내와 전화 버튼이 나옵니다.
- 사진은 Firebase Storage(유료 요금제 등록 필요) 대신 약 200KB 로 줄여 Firestore 에 넣습니다. 무료 저장 용량 1GB 안에서 대략 수천 장입니다.
- 다른 가족의 폰 알림은 앱이 열려 있을 때만 뜹니다. 닫아도 받으려면 FCM 푸시와 서버 함수(Firebase 유료 요금제 등록 필요)를 붙여야 합니다.
- 아이폰 사파리는 배터리 잔량을 주지 않습니다. 네이티브에서는 `@capacitor/device` 로 표시할 수 있습니다.
- 익명 로그인이라 브라우저 자료를 지우거나 폰을 바꾸면 새 사람으로 들어옵니다. 방장이 예전 이름을 내보내면 됩니다.
- Firestore 무료 한도(하루 읽기 5만, 쓰기 2만)를 넘으면 그날은 멈춥니다. 움직이는 동안 최소 10초, 멈춰 있으면 3분 간격으로만 저장해 줄여 두었고, `src/config.js` 의 `UPLOAD` 에서 조절합니다.
- 무료 지도 서버는 소규모 사용 기준입니다. 많은 사람에게 공개하려면 유료 지도 타일로 바꿔야 합니다.

## 8. 테스트

```bash
npm test             # 속도·도착·출발·저장 로직
npm run test:rules   # 보안 규칙 (자바 JDK 21 이상 필요, 에뮬레이터를 내려받음)
```
