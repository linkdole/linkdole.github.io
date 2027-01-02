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

[전국무료와이파이표준데이터](https://www.data.go.kr/data/15013116/standard.do) CSV와 제주공공와이파이 누리집(https://wifi.jeju.go.kr)의 `AP_INFO.xlsx`를 받은 뒤:

```bash
npm run data -- 표준데이터.csv AP_INFO.xlsx
```

제주 지역만 골라 보호·복지·의료 시설과 좌표가 틀린 줄을 빼고, 같은 장소를 묶어 `src/data/jejuWifi.json`을 새로 만듭니다(파이썬 3 필요).
외국어 이름은 `scripts/place-names.json`에서 가져오고, 없는 이름은 로마자로 적습니다.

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
scripts/build_data.py     공공데이터 CSV 변환
scripts/place-names.json  주요 장소 외국어 이름
.github/workflows/        자동 배포
```
