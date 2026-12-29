/**
 * 지금 달리는 도로의 제한 속도. 국토교통부 표준노드링크(최고제한속도)를 0.1도 칸으로 잘라 둔 것을 쓴다 (scripts/road_limits.py).
 * 참고용이다. 어린이 보호구역이나 최근에 바뀐 길은 실제 표지판과 다를 수 있다.
 * 자료는 kkiri 폴더 밖에 둔다. 안에 두면 앱이 '저절로 업데이트' 때 전국 것을 다 받는다.
 */
const BASE = 'https://linkdole.github.io/kkiri-speed/';
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
const NEAR = 22; // 도로 가운데에서 이만큼 안이어야 그 도로로 본다 (넓은 길의 폭 + GPS 오차)
const TURN = 30; // 가는 방향과 도로 방향이 이보다 벌어지면 다른 길(교차로·고가)이다

/** 한 줄 = '제한속도,점들'. 점은 십만분의 1도 단위의 차이값 */
export function readTile(text, x0, y0) {
  return text.split('\n').filter(Boolean).map((line) => {
    const cut = line.indexOf(',');
    const pts = [];
    let [i, x, y] = [cut + 1, 0, 0];
    const num = () => {
      let [n, shift] = [0, 1];
      for (;;) {
        const d = DIGITS.indexOf(line[i++]);
        n += (d & 31) * shift;
        shift *= 32;
        if (d < 32) return n % 2 ? -(n + 1) / 2 : n / 2;
      }
    };
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    while (i < line.length) {
      x += num(); y += num();
      const p = { lng: x0 / 10 + x / 1e5, lat: y0 / 10 + y / 1e5 };
      pts.push(p);
      box[0] = Math.min(box[0], p.lng); box[1] = Math.min(box[1], p.lat); box[2] = Math.max(box[2], p.lng); box[3] = Math.max(box[3], p.lat);
    }
    return { limit: Number(line.slice(0, cut)), pts, box };
  });
}

/** 그 자리·그 방향의 도로 제한 속도. 모르면 null. 고가 아래처럼 여러 길이 겹치면 헛빨강이 없도록 높은 쪽을 고른다 */
export function limitAt(links, { lat, lng, heading }) {
  if (!Number.isFinite(heading)) return null;
  const kx = 111195 * Math.cos((lat * Math.PI) / 180);
  const ky = 111195;
  const [px, py] = [NEAR / kx, NEAR / ky];
  const found = [];
  for (const { limit, pts, box } of links) {
    if (lng < box[0] - px || lng > box[2] + px || lat < box[1] - py || lat > box[3] + py) continue;
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = [(pts[i - 1].lng - lng) * kx, (pts[i - 1].lat - lat) * ky];
      const [dx, dy] = [(pts[i].lng - pts[i - 1].lng) * kx, (pts[i].lat - pts[i - 1].lat) * ky];
      const len = dx * dx + dy * dy;
      if (!len) continue;
      const k = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len));
      const d = Math.hypot(ax + dx * k, ay + dy * k);
      if (d > NEAR || d >= best) continue;
      const turn = Math.abs(((Math.atan2(dx, dy) * 180) / Math.PI - heading + 540) % 360 - 180);
      if (turn <= TURN) best = d;
    }
    if (best <= NEAR) found.push({ limit, d: best });
  }
  if (!found.length) return null;
  const close = Math.min(...found.map((f) => f.d)) + 10;
  const limits = found.filter((f) => f.d <= close).map((f) => f.limit);
  return limits.includes(0) ? null : Math.max(...limits); // 하나라도 값을 모르면 말하지 않는다
}

const tiles = new Map(); // '1265_334' -> 도로들. 받는 중이거나 없는 칸은 빈 목록
function tile(lat, lng) {
  const [x, y] = [Math.floor(lng * 10), Math.floor(lat * 10)];
  const key = `${x}_${y}`;
  if (!tiles.has(key)) {
    tiles.set(key, []);
    if (lat > 33 && lat < 39 && lng > 124 && lng < 132) {
      fetch(`${BASE}${key}.txt`).then((r) => (r.ok ? r.text() : r.status === 404 ? '' : Promise.reject(new Error(r.status))))
        .then((t) => tiles.set(key, readTile(t, x, y))).catch(() => setTimeout(() => tiles.delete(key), 30_000));
    }
    if (tiles.size > 30) tiles.delete(tiles.keys().next().value);
  }
  return tiles.get(key);
}
export const roadLimit = (loc) => (loc.status === 'vehicle' ? limitAt(tile(loc.lat, loc.lng), loc) : null);

const HOLD_MS = 3000; // 잠깐 튄 속도로 빨개지지 않게 이만큼 이어질 때만
/**
 * 제한 속도를 넘었는지 (순수 함수). 넘는 상태가 3초 이어지면 켜지고, 제한 속도 밑으로 내려오면 바로 꺼진다.
 * @returns { limit, since, over }
 */
export function overLimit(prev, limit, kmh, now) {
  // 교차로처럼 잠깐 도로를 못 찾는 틈에는 조금 전 값을 이어 쓴다
  const seen = limit ? { limit, at: now } : prev && now - prev.at < 6000 ? { limit: prev.limit, at: prev.at } : null;
  if (!seen) return null;
  if (kmh <= seen.limit + (prev && prev.over ? 0 : 2)) return { ...seen, since: 0, over: false };
  const since = (prev && prev.since) || now;
  return { ...seen, since, over: Boolean(prev && prev.over && prev.limit === seen.limit) || now - since >= HOLD_MS };
}
