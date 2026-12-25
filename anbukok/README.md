# 안부 콕 / げんき？

버튼 하나로 가족끼리 안부를 주고받는 웹앱(PWA)입니다. 빌드 과정 없이 폴더째 올리면 됩니다.

## 파일
- `index.html` — 앱 전체(화면·동작·문구). 맨 위 `FIREBASE_CONFIG`만 채우면 실제 모드로 바뀝니다.
- `firestore.rules` — Firebase에 붙여 넣을 보안 규칙
- `firebase-sdk.js` — Firebase 13.5.0 묶음(설정값을 넣었을 때만 불러옵니다)
- `sw.js`, `manifest.json`, `manifest.ja.json`, `icons/`, `fonts/` — 홈 화면 설치·오프라인·글꼴

## 실제로 쓰기: 알림 서버 (추천)
`_src/anbukok-server/README.md`의 단추로 Cloudflare에 올리고, 나온 주소를 `index.html` 맨 위 `SERVER_URL`에 넣습니다. 앱이 닫혀 있어도 알림이 울리고, 아래 Firebase 단계는 필요 없습니다.

## 다른 방법: Firebase 3단계 (앱이 열려 있을 때만 울립니다)
1. **프로젝트 만들고 설정값 붙여 넣기** — console.firebase.google.com에서 프로젝트를 만들고 웹 앱(`</>`)을 추가한 뒤, 나오는 `firebaseConfig` 값을 `index.html` 맨 위에 붙여 넣습니다.
2. **두 가지 켜기** — Authentication에서 "익명" 로그인을 켜고, Firestore Database를 서울(asia-northeast3), 프로덕션 모드로 만듭니다.
3. **보안 규칙 게시** — Firestore의 규칙 탭에 `firestore.rules` 내용을 모두 붙여 넣고 게시합니다.

## GitHub Pages에 올리기
저장소에 이 폴더 내용을 올리고 Settings → Pages에서 브랜치를 고르면 됩니다. 하위 폴더에 두어도 동작합니다.

## 알아 둘 점
- 닫힌 앱의 알림 소리는 휴대폰의 기본 알림 소리입니다. "삐삐!" 소리는 앱을 열었을 때 납니다.
- 아이폰은 먼저 '홈 화면에 추가'를 한 뒤, 그 아이콘으로 열어 방을 만들거나 들어가야 합니다.
- 고친 뒤에는 `index.html`의 `APP_VERSION`과 `sw.js`의 `CACHE` 숫자를 함께 올려 주세요.
