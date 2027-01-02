# 아트 QR 만들기 (구 꾸밈QR)

업종에 맞는 3D 그림과 글씨로 꾸민 QR 코드를 만드는 웹앱. 서버 없이 브라우저에서만 동작한다. (React + Vite + Tailwind CSS)

## 실행

    npm install
    npm run dev      # 내 컴퓨터에서 보기
    npm run build    # dist 폴더에 배포용 파일 만들기

배포 주소: https://linkdole.github.io/art-qr/ — 빌드한 뒤 `dist` 내용을 저장소의 `art-qr/`에 넣는다.

## 어디를 고치면 되나

| 바꿀 것 | 파일 |
|---|---|
| 업종·추천 문구·색상·글씨체 목록 | `src/presets.js` |
| 3D 그림 (384×384 PNG) | `public/icons/` |
| 글씨 효과 | `src/lettering.js` |
| 그림 배치·전체 구성 | `src/candy.js` |
| 가려도 되는 칸 계산 | `src/qr-safety.js` |
| 저장·영상·스캔 확인 | `src/output.js` |

## 스캔을 지키는 방법

1. 오류 복원 등급 H 고정, 둘레 여백 4칸.
2. 모서리 위치 탐색 무늬·타이밍·형식 정보 칸은 가리지 않는다. (긴 주소에서 가운데 스티커가 보조 정렬 무늬 일부를 가릴 수 있고, 오른쪽 아래 정렬 무늬는 항상 남긴다.)
3. 가린 칸을 전부 오류로 쳐도 복원 한도의 69%를 넘지 않는다.
4. 완성 그림을 앱이 세 조건(그대로·흐리게·기울고 어둡게)으로 판독기 두 개를 돌려 모두 통과해야 저장된다.

## 글꼴

Gaegu, Hi Melody, Dokdo, Bagel Fat One, Jua: SIL Open Font License 1.1. Permanent Marker: Apache License 2.0. 모두 Google Fonts에서 받아 자주 쓰는 한글 2,350자로 줄였다.
