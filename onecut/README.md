# 오늘의 한 컷

필터 없는 하루 한 장. 서버 없이 이 기기에만 저장하는 사진 다이어리 PWA.

## 배포
폴더 전체를 HTTPS 주소에 그대로 올리면 됩니다. 빌드 과정은 없습니다. (예: GitHub Pages 저장소의 `onecut/`)

## 수정할 때
`index.html`의 `VERSION`과 `sw.js`의 `CACHE` 숫자를 함께 올려 주세요.
기록은 IndexedDB `today-one-cut`에 있습니다. 이름을 바꾸거나 다른 주소로 옮기면 기존 기록이 보이지 않습니다.

## 글꼴
고운돋움, 나눔손글씨 펜 (SIL Open Font License, `fonts/OFL.txt`)
