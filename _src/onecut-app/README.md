# 그대로 한 장 / そのまま一枚 (스토어용 앱)

웹앱 `onecut/`을 그대로 담고, `native.js`로 앱 전용 기능(알림, 사진 앱 저장, 백업 내보내기)을 얹습니다.

- 앱 식별자: `com.linkdole.onecut` (스토어에 처음 올린 뒤에는 바꿀 수 없음)
- 화면은 앱 안에 들어 있어 인터넷 없이 열립니다. **웹을 고쳐도 앱은 바뀌지 않으니** 새 버전을 올려야 합니다.
- '함께 보는 사람(준비 중)' 칸은 `build-www.mjs`가 빼고 만듭니다.

## 만들기
Node 24, `npm ci && npm run sync`. 안드로이드는 JDK 21, 아이폰은 맥과 Xcode가 필요합니다.
`main`에 올리면 깃허브가 두 앱을 만들어 보고(서명 없음), 아이폰 화면을 `onecut-app-check` 가지에 남깁니다.

## 버전 올리기
`package.json`의 version, `android/app/build.gradle`의 versionCode·versionName, Xcode 프로젝트의 MARKETING_VERSION·CURRENT_PROJECT_VERSION
