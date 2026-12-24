# 그대로 한 장

필터 없이 하루 사진 한 장. 서버 없이 이 기기에만 저장하는 사진 다이어리 PWA.

## 배포
폴더 전체를 HTTPS 주소에 그대로 올리면 됩니다. 빌드 과정은 없습니다. (예: GitHub Pages 저장소의 `onecut/`)

## 수정할 때
`index.html`의 `VERSION`과 `sw.js`의 `CACHE` 숫자를 함께 올려 주세요.
기록은 IndexedDB `today-one-cut`에 있습니다. 이름을 바꾸거나 다른 주소로 옮기면 기존 기록이 보이지 않습니다.

## 글꼴
고운돋움, 나눔손글씨 펜, Yomogi, Zen Maru Gothic (SIL Open Font License, `fonts/OFL.txt`)

## 일본어
`index.html`의 `JA` 표에 한국어 문장과 일본어 문장이 짝으로 있습니다. 새 문구를 넣으면 이 표에도 넣어 주세요.
`fonts/ui-ja.woff2`에는 화면에 쓰는 일본어 글자만 들어 있어, 없는 글자는 기기 글꼴로 나옵니다.
일본에 보낼 주소는 `ja/`입니다.
