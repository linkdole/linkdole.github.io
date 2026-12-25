export const APP_NAME = '곁';
export const APP_VERSION = 'v2';

// 이동 상태 기준 (km/h)
export const STILL_BELOW_KMH = 1.5;
export const VEHICLE_FROM_KMH = 15;

// 위치 업로드 간격. 짧게 하면 더 실시간이지만 Firestore 무료 한도를 빨리 쓴다.
export const UPLOAD = {
  minIntervalMs: 10_000, // 움직일 때 최소 간격
  minMoveM: 15, // 이만큼 움직이면 업로드
  movingMaxMs: 60_000, // 움직이는 중이면 늦어도 이 간격마다
  stillMaxMs: 180_000, // 멈춰 있어도 이 간격마다 생존 신호
};

export const STALE_MS = 10 * 60_000; // 이보다 오래되면 '연결 끊김'으로 표시
export const TRACK_KEEP_DAYS = 30; // 내 이동 경로 보관 기간
export const RECENT_PATH_HOURS = 3; // 지도의 최근 경로 버튼이 보여 줄 시간

export const RADIUS = { min: 50, max: 500, step: 10, initial: 100 };

export const MEMBER_COLORS = ['#0E5A60', '#D9691F', '#5B4B9A', '#B23A5E', '#2F6DB5', '#4E7D2A', '#8A5A2B', '#3C4A4D'];
export const MEMBER_EMOJIS = ['🧑', '👨', '👩', '👦', '👧', '👴', '👵', '👶', '🐶', '🐱', '🐰', '🐻', '🦊', '🐯', '🐧', '🐢'];
export const PLACE_KINDS = [
  { id: 'home', label: '집', emoji: '🏠' },
  { id: 'school', label: '학교', emoji: '🏫' },
  { id: 'academy', label: '학원', emoji: '📚' },
  { id: 'work', label: '회사', emoji: '🏢' },
  { id: 'stop', label: '정류장', emoji: '🚏' },
  { id: 'etc', label: '기타', emoji: '📍' },
];
export const placeEmoji = (kind) => (PLACE_KINDS.find((k) => k.id === kind) || PLACE_KINDS[5]).emoji;

export const DEFAULT_CENTER = [33.4996, 126.5312]; // 첫 위치를 받기 전 지도 중심
