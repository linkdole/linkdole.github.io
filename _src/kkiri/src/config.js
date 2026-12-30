export const APP_NAME = '끼리';
export const APP_NAME_EN = 'Kkiri';
export const APP_TAGLINE = '우리끼리 실시간 위치·추억 지도';
export const APP_VERSION = import.meta.env?.VITE_APP_VERSION || 'v11.4'; // 시험할 때만 낮은 버전으로 만든다
export const WEB_URL = 'https://linkdole.github.io/kkiri/'; // 앱에서 초대를 보낼 때 쓰는 주소

export const PRIVACY_URL = `${WEB_URL}privacy.html`;
export const CONTACT = 'linkdole@naver.com'; // 문의·신고를 받는 곳
export const IS_STORE = import.meta.env?.VITE_STORE === '1'; // 앱스토어에 내는 판. 화면을 저절로 바꾸지 않는다

export const SERVER_URL = 'https://kkiri-server.han0829.workers.dev'; // 아이폰에서 앱을 닫아도 알림을 보내 주는 서버 (server/README.md)

// 브이월드(국토교통부) 무료 인증키. 넣으면 위성지도가 건물이 보일 만큼 선명해진다. 브라우저에 드러나도 되는 지도용 키다.
export const VWORLD_KEY = import.meta.env?.VITE_VWORLD_KEY || '30C5A050-3672-40B6-866B-578F2A6C7811';

// 이동 상태 기준 (km/h)
export const STILL_BELOW_KMH = 1.5;
export const VEHICLE_FROM_KMH = 15;

// 위치 업로드 간격. 짧게 하면 더 실시간이지만 Firestore 무료 한도를 빨리 쓴다.
export const UPLOAD = {
  minIntervalMs: 10_000, // 움직일 때 최소 간격
  vehicleMs: 4_000, // 차로 이동하며 화면을 켜 두었을 때. 지도에서 끊기지 않고 이어져 보이게
  vehicleBackMs: 12_000, // 차로 이동하며 화면이 꺼져 있을 때
  trailMs: 9_000, // 이동 경로 점은 이보다 자주 남기지 않는다(무료 한도 아끼기)
  minMoveM: 15, // 이만큼 움직이면 업로드
  movingMaxMs: 60_000, // 움직이는 중이면 늦어도 이 간격마다
  stillMaxMs: 180_000, // 멈춰 있어도 이 간격마다 생존 신호
};

export const STALE_MS = 10 * 60_000; // 이보다 오래되면 '연결 끊김'으로 표시
export const REST_STALE_MS = 12 * 3600_000; // 앱(아이폰·안드로이드)은 멈춰 있으면 GPS 를 끄고 쉰다. 그동안은 끊긴 것이 아니다
/** 위치가 끊긴 것으로 볼지 */
export const isStale = (loc, now) => now - loc.updatedAt > (loc.rest ? REST_STALE_MS : STALE_MS);
export const TRACK_KEEP_DAYS = 365; // 내 이동 경로 보관 기간
export const BUBBLE_MS = 10 * 60_000; // 이보다 오래된 한마디는 지도에 띄우지 않는다
export const BUBBLE_SHOW_MS = 20_000; // 처음 본 때부터 머리 위에 보여 줄 시간
export const QUICK_MESSAGES = ['버스 탔어', '곧 도착', '전화 줘', '도착했어'];
/** 지금 뭐 해: 지도에서 얼굴 위에 보이는 내 상태 */
export const MOODS = [
  { id: 'eat', emoji: '🍽️', label: '식사 중' }, { id: 'work', emoji: '💻', label: '일하는 중' }, { id: 'drive', emoji: '🚗', label: '운전 중' }, { id: 'study', emoji: '📚', label: '공부 중' },
  { id: 'cafe', emoji: '☕', label: '커피 한잔' }, { id: 'beer', emoji: '🍻', label: '한잔 중' }, { id: 'sport', emoji: '🏃', label: '운동 중' }, { id: 'shop', emoji: '🛒', label: '장 보는 중' },
  { id: 'movie', emoji: '🎬', label: '영화 보는 중' }, { id: 'trip', emoji: '✈️', label: '여행 중' }, { id: 'sleep', emoji: '😴', label: '자는 중' }, { id: 'sick', emoji: '🤒', label: '아파요' },
];
export const MOOD_KEEP_MS = 4 * 3600_000;
export const MEMORY_EMOJIS = ['🌅', '🌊', '🌸', '🌷', '🎂', '🍜', '☕', '🎒', '⚽', '🎵', '💛', '🎉'];

export const RADIUS = { min: 50, max: 500, step: 10, initial: 100 };

export const MEMBER_COLORS = ['#C4921B', '#D9691F', '#5B4B9A', '#B23A5E', '#D77A9A', '#4E7D2A', '#8A5A2B', '#5A535F'];
/** 청록·파랑·청회색을 쓰던 때 고른 색은 새 색으로 보여 준다 */
const OLD_COLORS = { '#0E5A60': '#C4921B', '#2F6DB5': '#D77A9A', '#3C4A4D': '#5A535F' };
export const freshColor = (m) => (OLD_COLORS[m.color] ? { ...m, color: OLD_COLORS[m.color] } : m);
export const MEMBER_EMOJIS = ['🧑', '👨', '👩', '👦', '👧', '👴', '👵', '👶', '🐶', '🐱', '🐰', '🐻', '🦊', '🐯', '🐧', '🐢', '🧔', '🐼', '🐹', '🐨', '🦁', '🐷', '🦄', '🐥'];
/** 그림은 public/places/{id}.webp (scripts/places3d.py 로 만든 입체 건물) */
export const PLACE_KINDS = [
  { id: 'home', label: '집', tab: 'home' }, { id: 'apt', label: '아파트', tab: 'home' }, { id: 'house', label: '단독주택', tab: 'home' }, { id: 'villa', label: '빌라', tab: 'home' }, { id: 'oneroom', label: '원룸', tab: 'home' },
  { id: 'dorm', label: '기숙사', tab: 'home' }, { id: 'rural', label: '시골집', tab: 'home' }, { id: 'family', label: '친척 집', tab: 'home' },
  { id: 'school', label: '학교' }, { id: 'academy', label: '학원' }, { id: 'kids', label: '어린이집' }, { id: 'work', label: '회사' },
  { id: 'mart', label: '마트' }, { id: 'hospital', label: '병원' }, { id: 'hair', label: '미용실' }, { id: 'library', label: '도서관' }, { id: 'church', label: '교회' }, { id: 'temple', label: '절' },
  { id: 'police', label: '경찰서' }, { id: 'farm', label: '밭' }, { id: 'etc', label: '기타' },
  { id: 'stop', label: '버스정류장', tab: 'move' }, { id: 'station', label: '기차역', tab: 'move' }, { id: 'airport', label: '공항', tab: 'move' }, { id: 'port', label: '항구', tab: 'move' }, { id: 'fuel', label: '주유소', tab: 'move' },
  { id: 'food', label: '맛집', tab: 'out' }, { id: 'cafe', label: '카페', tab: 'out' }, { id: 'hotel', label: '숙소', tab: 'out' }, { id: 'beach', label: '바다', tab: 'out' }, { id: 'peak', label: '산·오름', tab: 'out' },
  { id: 'park', label: '공원', tab: 'out' }, { id: 'movie', label: '영화관', tab: 'out' }, { id: 'sport', label: '운동', tab: 'out' }, { id: 'pool', label: '수영장', tab: 'out' },
];
export const PLACE_TABS = [{ id: 'home', label: '집' }, { id: 'daily', label: '생활' }, { id: 'move', label: '교통' }, { id: 'out', label: '나들이' }];
export const placeTab = (kind) => PLACE_KINDS.find((k) => k.id === kind)?.tab || 'daily';
/** 집은 건물보다 누구 집인지가 중요하다. 눌러서 이름을 넣는다 */
export const HOME_NAMES = ['우리 집', '딸 집', '아들 집', '부모님 집', '친구 집', '할머니 집', '이모 집', '삼촌 집'];
const NAMED = {
  apt: /아파트|푸르지오|래미안|힐스테이트|더샵|아이파크/, house: /단독주택|전원주택|타운하우스/, villa: /빌라|연립|맨션/, oneroom: /원룸|오피스텔/, dorm: /기숙사/,
  airport: /공항/, port: /여객터미널|선착장|항구|포구|[가-힣]항(?![가-힣])/, station: /기차역|[가-힣]역(?![가-힣])/, stop: /정류[장소]|버스터미널|시외버스|고속버스/, fuel: /주유소|충전소/,
  kids: /어린이집|유치원/, school: /학교|대학/, academy: /학원|교습소/, library: /도서관/, hospital: /병원|의원|치과|약국|보건소/, hair: /미용실|이발소|헤어/, church: /교회|성당/, police: /경찰서|파출소|지구대/, farm: /농장|텃밭|과수원/,
  food: /버거|맥도날드|롯데리아|맘스터치|치킨|통닭|피자|식당|국밥|국수/, mart: /마트|편의점|시장(?![가-힣])/, cafe: /카페|커피|스타벅스|베이커리|제과/, hotel: /호텔|리조트|펜션|모텔|게스트하우스|민박|콘도/, beach: /해수욕장|해변|비치/, peak: /오름|산봉|한라산|등산로/, park: /공원|수목원|휴양림/, movie: /영화관|시네마|CGV|메가박스/i, pool: /수영장|워터파크/, sport: /체육관|헬스|경기장|운동장|골프/,
};
/** 이름으로 장소 종류를 짐작한다. 여러 개가 걸리면 가장 뒤에 나온 말을 따른다 ('공항 주유소' → 주유소) */
export function kindFromName(name) {
  let best = null; let at = -1;
  for (const [kind, re] of Object.entries(NAMED)) {
    const m = re.exec(String(name || ''));
    if (m && m.index + m[0].length > at) { best = kind; at = m.index + m[0].length; }
  }
  return best;
}
export const placeSrc = (kind) => `./places/${PLACE_KINDS.some((k) => k.id === kind) ? kind : 'etc'}.webp`;
export const NEAR_M = 1000; // 장소 반경 밖 이만큼 안으로 들어오면 '곧 도착'

export const DEFAULT_CENTER = [33.4996, 126.5312]; // 첫 위치를 받기 전 지도 중심

export const LOW_BATTERY = 15; // 이 밑으로 떨어지고 충전 중이 아니면 가족에게 알린다
export const TOGETHER_M = 50; // 이 안에 모이면 '같이 있음'
export const EXPLORE_KM = 3; // 다녀온 동네 비율을 재는 집 둘레
export const TRIP_MAX_MS = 4 * 3600_000; // '가는 중'은 이만큼 지나면 저절로 끝난다
