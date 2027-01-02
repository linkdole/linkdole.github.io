# Jeju Wi-Fi

외국인 여행객용 제주 무료 와이파이 안내 PWA (영어·한국어·일본어·중국어 간체·번체)

## 실행

```bash
npm install
npm run dev      # 개발 화면
npm run build    # dist/ 에 배포 파일 생성
npm run preview  # 오프라인 기능까지 확인
```

## GitHub Pages 배포

1. 이 폴더 내용을 저장소의 `main` 브랜치에 올립니다.
2. 저장소 Settings → Pages → Source 를 **GitHub Actions** 로 선택합니다(처음 한 번).
3. 이후에는 올릴 때마다 자동 배포됩니다.

`base`가 상대 경로라서 저장소 이름과 상관없이 동작합니다.

## 실제 공공데이터로 교체

[전국무료와이파이표준데이터](https://www.data.go.kr/data/15013116/standard.do) CSV를 받은 뒤:

```bash
npm run data -- 받은파일.csv
```

제주 지역만 골라 `src/data/jejuWifi.json`을 새로 만듭니다. EUC-KR·UTF-8 모두 읽습니다.
장소 이름은 한국어만 들어 있으므로 외국어 이름은 JSON의 `name`에 따로 추가해야 합니다.

## 자주 고치는 곳

| 바꿀 것 | 파일 |
| --- | --- |
| eSIM·VPN 제휴 주소, 자매 앱 주소 | `src/config/links.ts` |
| 화면 문구 | `src/i18n/locales/*.json` |
| 와이파이 목록 | `src/data/jejuWifi.json` |
| 광고판 | `src/components/BillboardAd.tsx`, 문구는 locales의 `ad` |
| 색상 | `src/index.css` 의 `@theme` |
| 버전 표시 | `package.json` 의 `version` |

## 폴더 구조

```
src/
├─ App.tsx                탭 전환
├─ pages/                 NearbyPage · GuidePage · MorePage
├─ components/            카드, 탭 바, 복사 버튼, 아코디언 등
├─ hooks/                 위치(GPS), 오프라인 상태
├─ i18n/                  translations.ts, locales/*.json
├─ data/                  jejuWifi.ts(형식), jejuWifi.json(목록), bases.ts(기준 위치)
├─ utils/                 distance.ts(Haversine), clipboard.ts
└─ config/links.ts        외부 링크
scripts/csv-to-json.mjs   공공데이터 CSV 변환
.github/workflows/        자동 배포
```
