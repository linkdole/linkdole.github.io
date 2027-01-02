// 공공데이터포털 "전국무료와이파이표준데이터" CSV → src/data/jejuWifi.json
// 사용법: npm run data -- 받은파일.csv
import { readFileSync, writeFileSync } from 'node:fs'

const file = process.argv[2]
if (!file) {
  console.error('사용법: npm run data -- 받은파일.csv')
  process.exit(1)
}

// 공공데이터 CSV는 UTF-8 또는 EUC-KR입니다. UTF-8로 안 읽히면 EUC-KR로 다시 읽습니다.
const bytes = readFileSync(file)
let text
try {
  text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
} catch {
  text = new TextDecoder('euc-kr').decode(bytes)
}

function parseCsv(input) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < input.length; i++) {
    const c = input[i]
    if (quoted) {
      if (c === '"' && input[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows
}

const [header = [], ...rows] = parseCsv(text.replace(/^\uFEFF/, ''))
const norm = (s) => s.replace(/[\s_()]/g, '').toUpperCase()
const column = (...names) => header.findIndex((h) => names.map(norm).includes(norm(h)))
const col = {
  name: column('설치장소명'),
  sido: column('설치시도명'),
  type: column('설치시설구분', '설치시설구분명'),
  ssid: column('와이파이SSID'),
  road: column('소재지도로명주소'),
  lot: column('소재지지번주소'),
  lat: column('위도', 'WGS84위도'),
  lng: column('경도', 'WGS84경도'),
}
for (const key of ['name', 'ssid', 'lat', 'lng']) {
  if (col[key] < 0) {
    console.error(`필요한 칸을 찾지 못했습니다: ${key}\n파일의 칸 이름: ${header.join(', ')}`)
    process.exit(1)
  }
}

function category(s) {
  if (/공항|여객|항만|크루즈|선착장/.test(s)) return 'port'
  if (/버스|정류|터미널|환승|교통/.test(s)) return 'bus'
  if (/카페|커피|편의점|GS25|CU|세븐일레븐|이마트24/i.test(s)) return 'cafe'
  return 'tour'
}

const spots = new Map()
let skipped = 0
for (const row of rows) {
  const get = (key) => (col[key] < 0 ? '' : (row[col[key]] ?? '').trim())
  if (!`${get('sido')} ${get('road')} ${get('lot')}`.includes('제주')) continue
  const name = get('name')
  const lat = Number(get('lat'))
  const lng = Number(get('lng'))
  if (!name || !(lat > 33 && lat < 34.05 && lng > 126.05 && lng < 127.05)) {
    skipped++
    continue
  }
  // 표준데이터는 SSID마다 한 줄이므로, 같은 장소는 하나로 합칩니다.
  const key = `${name}|${lat.toFixed(4)}|${lng.toFixed(4)}`
  const spot = spots.get(key) ?? {
    id: `w${spots.size + 1}`,
    category: category(`${name} ${get('type')}`),
    name: { ko: name },
    ssids: [],
    lat,
    lng,
  }
  const ssid = get('ssid')
  if (ssid && !spot.ssids.includes(ssid)) spot.ssids.push(ssid)
  spots.set(key, spot)
}

if (spots.size === 0) {
  console.error('제주 지역 데이터가 한 건도 없어 기존 목록을 그대로 두었습니다.')
  process.exit(1)
}

const lines = [...spots.values()].map((s) => `    ${JSON.stringify(s)}`).join(',\n')
const meta = `  "isSample": false,\n  "source": "전국무료와이파이표준데이터",\n  "updatedAt": "${new Date().toISOString().slice(0, 10)}",\n`
writeFileSync(new URL('../src/data/jejuWifi.json', import.meta.url), `{\n${meta}  "spots": [\n${lines}\n  ]\n}\n`)
console.log(`완료: 제주 ${spots.size}곳 저장 (좌표가 없거나 잘못된 ${skipped}줄 제외)`)
