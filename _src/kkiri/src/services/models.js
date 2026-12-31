/** 지도에 세우는 입체 모형. 그림은 public/models/models.webp 한 장 (scripts/models.py). 상표는 그리지 않는다 */
export const MODELS = ('ilchul hallasan harubang jeongbang udo gyeongbok namsan gwanghwa suwon nami seorak gyeongpo bulguk cheomseong hahoe hanok gwangan haeundae yeosu dokdo '
  + 'air port dept mart rail bus hospital stadium market church cathedral temple light beach fall mount palace fun zoo aqua ice wear bread cafe store burger').split(' ');

/** 제 모습 그대로 만든 명소. 이름이 꼭 같아야 한다 */
export const FAMOUS = {
  성산일출봉: 'ilchul', '한라산 백록담': 'hallasan', 북촌돌하르방공원: 'harubang', 정방폭포: 'jeongbang', 우도등대: 'udo', 경복궁: 'gyeongbok', 남산서울타워: 'namsan', 광화문: 'gwanghwa', '수원 화성': 'suwon', 남이섬: 'nami',
  '설악산 국립공원': 'seorak', 경포해수욕장: 'gyeongpo', 불국사: 'bulguk', '경주 첨성대': 'cheomseong', '안동 하회마을': 'hahoe', '전주 한옥마을': 'hanok', 광안대교: 'gwangan', '해운대 해수욕장': 'haeundae', 여수해상케이블카: 'yeosu', 독도: 'dokdo',
};
/** 명소 목록(landmarks.json)에 없는 곳: [이름, 경도, 위도, 갈래, 보이기 시작하는 배율] */
export const EXTRA = [
  ['한라산 백록담', 126.5333, 33.3614, 'peak', 7], ['광화문', 126.9769, 37.576, 'old', 9], ['경주 첨성대', 129.219, 35.8347, 'old', 7], ['안동 하회마을', 128.518, 36.539, 'old', 7],
  ['전주 한옥마을', 127.1526, 35.8147, 'old', 7], ['여수해상케이블카', 127.7425, 34.7306, 'fun', 8], ['독도', 131.8668, 37.2415, 'sight', 5],
];
/** 모형이 대신 서므로 멀리서는 이름을 되풀이하지 않는다 */
const DOUBLE = new Set(['한라산국립공원', '독도 천연보호구역', '광화문광장', '수원화성', '첨성대']);
export const spotZoom = (name, z) => (DOUBLE.has(name) ? Math.max(z, 11) : z);
// 전철역까지 모두 세우면 수도권이 역으로 덮인다
const BIG_RAIL = new Set('서울 용산 청량리 수서 광명 수원 행신 영등포 평택지제 천안아산 오송 대전 서대전 김천구미 동대구 대구 경주 신경주 울산 태화강 부산 구포 부전 익산 정읍 광주송정 광주 목포 나주 전주 남원 순천 여수엑스포 강릉 평창 원주 만종 춘천 안동 영주 포항 마산 창원 창원중앙 진주 밀양 제천 충주 정동진 동해 군산 보령 홍성'.split(' '));

export function modelOf(name, kind) {
  if (FAMOUS[name]) return FAMOUS[name];
  if (DOUBLE.has(name)) return '';
  const t = (re) => re.test(name);
  if (t(/등대$/) && !t(/방파제|유람/)) return 'light';
  if (t(/(대|주교좌)?성당$/)) return 'cathedral';
  if (t(/교회$/)) return 'church';
  if (t(/한옥마을$/)) return 'hanok';
  if (t(/(민속|전통)마을$/)) return 'hahoe';
  switch (kind) {
    case 'air': return 'air';
    case 'ship': return t(/항$|터미널/) && !t(/유람선/) ? 'port' : '';
    case 'rail': return BIG_RAIL.has(name.replace(/역$/, '')) ? 'rail' : '';
    case 'bus': return t(/터미널/) ? 'bus' : '';
    case 'shop': return t(/백화점/) ? 'dept' : t(/시장$/) ? 'market' : t(/이마트|롯데마트|홈플러스|코스트코|트레이더스|하나로마트/) ? 'mart' : '';
    case 'sport': return t(/경기장|스타디움|야구장|운동장/) ? 'stadium' : '';
    case 'hospital': return 'hospital';
    case 'beach': return 'beach';
    case 'fall': return 'fall';
    case 'old': return t(/[가-힣](사|암)$/) ? 'temple' : t(/궁$/) ? 'palace' : '';
    case 'park': return t(/국립공원/) ? 'mount' : '';
    case 'fun': return t(/동물원|서울대공원/) ? 'zoo' : t(/아쿠아|수족관/) ? 'aqua' : t(/월드$|랜드$|테마파크|캐리비안/) ? 'fun' : '';
    default: return '';
  }
}

/** 가까이에서도 명소 목록의 것으로 세우는 모형. 나머지는 가까이 가면 바탕 지도의 자리에 선다 */
export const STAYS = new Set([...Object.values(FAMOUS), 'air', 'beach', 'fall', 'light', 'mount', 'hahoe', 'hanok']);

/** 바탕 지도(OpenMapTiles)의 장소에 세울 모형을 고르는 지도 규칙. 없으면 빈 글자. shops: 가게까지 (바짝 다가갔을 때) */
export function modelRule(nameOf, menu, shops) {
  const has = (...w) => ['any', ...w.map((x) => ['in', x, nameOf])];
  const ends = (...w) => ['any', ...w.map((x) => ['==', ['slice', nameOf, ['max', 0, ['-', ['length', nameOf], x.length]]], x])];
  const cls = (...c) => ['match', ['get', 'class'], c, true, false];
  const sub = (...c) => ['match', ['get', 'subclass'], c, true, false];
  return ['case',
    ['all', cls('hospital'), has('대학교', '대병원', '의료원', '종합병원', '성모병원')], 'hospital',
    ['all', cls('railway'), sub('station')], ['case', ['match', ['case', ends('역'), ['slice', nameOf, 0, ['-', ['length', nameOf], 1]], nameOf], [...BIG_RAIL], true, false], 'rail', ''],
    sub('bus_station'), 'bus',
    cls('ferry_terminal'), 'port',
    ['all', cls('stadium'), has('경기장', '스타디움', '야구장', '운동장', '파크')], 'stadium',
    cls('zoo'), 'zoo', cls('aquarium'), 'aqua', cls('theme_park'), 'fun',
    ['all', cls('castle', 'attraction'), ends('궁')], 'palace',
    ends('성당'), 'cathedral',
    ['all', cls('place_of_worship'), ends('교회')], 'church',
    ['all', cls('place_of_worship'), ends('사', '암')], 'temple',
    ['any', sub('department_store'), ['all', cls('shop', 'grocery'), has('백화점')]], ['case', has('백화점', '아울렛', '아웃렛'), 'dept', ''],
    ['all', cls('shop', 'grocery'), ends('시장')], 'market',
    ['all', cls('shop', 'grocery'), has('이마트', '롯데마트', '홈플러스', '코스트코', '트레이더스', '하나로마트'), ['!', has('24', '에브리데이', '익스프레스')]], 'mart',
    ...(shops ? [
      sub('convenience'), 'store',
      cls('clothing_store'), 'wear',
      ['==', menu, 'poi-burger'], 'burger', ['==', menu, 'poi-ice'], 'ice', ['==', menu, 'poi-bread'], 'bread', ['==', menu, 'poi-cafe'], 'cafe',
    ] : []),
    ''];
}
