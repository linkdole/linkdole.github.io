import { distanceM } from './geo.js';

/**
 * 구간단속. 경찰과 같은 방법으로 잰다: 시작점을 지난 때부터 도로를 따라 간 거리 ÷ 걸린 시간.
 * 길은 경찰청의 시작·끝 카메라를 국토교통부 도로로 이어 만든 것(scripts/sections.py)과 가족이 직접 넣은 것(pins 의 camsec)을 쓴다.
 */
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
const M = 111_195;
export function decode(code) {
  const pts = [];
  let [i, x, y] = [0, 0, 0];
  const num = () => {
    let [n, shift] = [0, 1];
    while (i < code.length) {
      const d = DIGITS.indexOf(code[i++]);
      n += (d & 31) * shift; shift *= 32;
      if (d < 32) break;
    }
    return n % 2 ? -(n + 1) / 2 : n / 2;
  };
  while (i < code.length) { x += num(); y += num(); pts.push({ lng: x / 1e5, lat: y / 1e5 }); }
  return pts;
}
export function encode(pts) {
  let [out, px, py] = ['', 0, 0];
  const num = (v) => { let n = v >= 0 ? 2 * v : -2 * v - 1; let o = ''; while (n >= 32) { o += DIGITS[32 + (n % 32)]; n = Math.floor(n / 32); } return o + DIGITS[n]; };
  for (const p of pts) { const [x, y] = [Math.round(p.lng * 1e5), Math.round(p.lat * 1e5)]; out += num(x - px) + num(y - py); [px, py] = [x, y]; }
  return out;
}
/** 달릴 때 쓰기 좋게: 점마다 시작에서의 거리. 전체 길이는 적힌 값(len)에 맞춘다 */
export function makeSection({ id, limit, len, name, roads, pts, family }) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + distanceM(pts[i - 1], pts[i]));
  const k = len / (cum.at(-1) || 1);
  const [lats, lngs] = [pts.map((p) => p.lat), pts.map((p) => p.lng)];
  return { id, limit, len, name, roads, pts, family, cum: cum.map((c) => c * k), box: [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)] };
}
/** 파일 읽기. '-1'·'-2' 줄은 짝을 못 찾은 시작·끝 자리 */
export function readSections(text) {
  const [list, loose] = [[], []];
  for (const line of text.split('\n').filter(Boolean)) {
    const f = line.split(',');
    if (f[0][0] === '-') { loose.push({ end: f[0] === '-2', limit: Number(f[1]), lng: f[2] / 1e5, lat: f[3] / 1e5 }); continue; }
    const pts = decode(f[4]);
    if (pts.length > 1) list.push(makeSection({ id: `s${pts[0].lng.toFixed(5)}${pts[0].lat.toFixed(5)}${pts.at(-1).lng.toFixed(5)}`, limit: Number(f[0]), len: Number(f[1]), name: f[2], roads: f[3].split('|'), pts }));
  }
  return { list, loose };
}

const turnOf = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
/**
 * 구간 길 위의 자리. s = 시작에서 온 거리(시작 전이면 음수, 끝을 지났으면 len 보다 크다), d = 길에서 벗어난 거리
 * from~to 안에서만 찾는다: 길이 굽어 되돌아오는 곳에서 엉뚱한 쪽에 붙지 않게
 */
export function onSection(sec, { lat, lng, heading }, from = -Infinity, to = Infinity) {
  const kx = M * Math.cos((lat * Math.PI) / 180);
  let best = null;
  const { pts, cum } = sec;
  const end = pts.length - 1;
  for (let i = 1; i <= end; i++) {
    if (cum[i] < from || cum[i - 1] > to) continue;
    const [ax, ay] = [(pts[i - 1].lng - lng) * kx, (pts[i - 1].lat - lat) * M];
    const [dx, dy] = [(pts[i].lng - pts[i - 1].lng) * kx, (pts[i].lat - pts[i - 1].lat) * M];
    const l2 = dx * dx + dy * dy;
    if (!l2) continue;
    if (Number.isFinite(heading) && turnOf((Math.atan2(dx, dy) * 180) / Math.PI, heading) > 45) continue;
    let k = -(ax * dx + ay * dy) / l2;
    // 첫 토막의 앞과 마지막 토막의 뒤는 곧게 이어진 것으로 본다
    if (i > 1) k = Math.max(0, k);
    if (i < end) k = Math.min(1, k);
    const d = Math.hypot(ax + dx * k, ay + dy * k);
    if (!best || d < best.d) best = { d, s: k < 0 || k > 1 ? (k < 0 ? k * Math.sqrt(l2) : sec.len + (k - 1) * Math.sqrt(l2)) : cum[i - 1] + (cum[i] - cum[i - 1]) * k };
  }
  return best;
}

const ROAD = 32; // 길 가운데에서 이만큼 안 (넓은 고속도로의 끝 차로 + GPS 오차)
const GAP = 12_000; // 앞뒤 위치가 이보다 벌어지면 시작점을 지난 때를 믿을 수 없다
const DONE_MS = 10_000;
const AWAY_MS = 40 * 60_000; // 휴게소에 들러도 이어서 잰다
const nearBox = (sec, f, m) => { const [y, x] = [m / M, m / (M * 0.8)]; return f.lng > sec.box[0] - x && f.lng < sec.box[2] + x && f.lat > sec.box[1] - y && f.lat < sec.box[3] + y; };
const kmh = (m, ms) => (m / ms) * 3600;

/** 시작점을 방금 지났나. 지났으면 지난 때(두 위치 사이를 거리로 나눈 값)를 준다 */
function crossed(sec, prev, f) {
  if (!prev || f.t - prev.t > GAP || f.t <= prev.t || !nearBox(sec, f, 60)) return null;
  const b = onSection(sec, f, 0, 700);
  if (!b || b.d > ROAD || b.s < 0 || b.s > 600) return null;
  const a = onSection(sec, { lat: prev.lat, lng: prev.lng }, 0, 1);
  if (!a || a.s >= 0 || a.s < -600 || a.d > ROAD + Math.min(40, -a.s * 0.15)) return null;
  return { t0: prev.t + (f.t - prev.t) * (-a.s / (b.s - a.s)), s: b.s };
}

/**
 * 새 위치 하나를 먹인다 (순수 함수).
 * fix = { lat, lng, heading, t, kmh, driving, accuracy, road }. road = 지금 도로 이름(모르면 '')
 * state.run = { id, t0(시작점을 지난 때. 못 보았으면 null), s, t, away } / state.done = { id, avg, at }
 */
export function sectionStep(state, sections, fix) {
  const old = state || {};
  if ((fix.accuracy || 0) > 60 || (old.last && fix.t <= old.last.t)) return old;
  const last = { lat: fix.lat, lng: fix.lng, t: fix.t };
  const fits = (sec) => !fix.road || !sec.roads.length || sec.roads.includes(fix.road);
  let { run, done } = old;
  if (done && fix.t - done.at > DONE_MS) done = null;
  if (run) {
    const sec = sections.find((x) => x.id === run.id);
    const dt = fix.t - run.t;
    const p = sec && onSection(sec, fix, run.s - 150, run.s + (dt / 3600) * 200 + 200);
    if (!sec || dt > AWAY_MS) run = null;
    else if (p && p.d <= (p.s > sec.len ? ROAD + 30 : 45) && p.s > run.s - 150) {
      if (p.s >= sec.len) {
        const at = run.t + dt * ((sec.len - run.s) / Math.max(1, p.s - run.s));
        // 굴 안에서 끝나 위치가 끊겼다가 한참 뒤에 잡혔으면 끝을 지난 때를 알 수 없다
        done = { id: sec.id, limit: sec.limit, avg: run.t0 != null && dt <= GAP ? kmh(sec.len, at - run.t0) : null, at: fix.t };
        run = null;
      } else run = { ...run, s: Math.max(run.s, p.s), t: fix.t, away: false };
    } else if (distanceM(fix, sec.pts.at(-1)) > sec.len + 3000 || (p && p.s > sec.len + 300)) run = null;
    else run = { ...run, away: true };
  }
  if (!run || run.away || run.t0 == null) {
    let hit = null;
    if (fix.driving) for (const sec of sections) { const c = sec.id !== run?.id && fits(sec) ? crossed(sec, old.last, fix) : null; if (c && (!hit || c.s < hit.s)) hit = { id: sec.id, ...c }; }
    if (hit) return { last, run: { id: hit.id, t0: hit.t0, s: hit.s, t: fix.t, away: false }, done: null };
  }
  // 중간에서 앱을 켰거나 나들목으로 들어왔다. 길이 겹쳐 보인 것이 아니게 이어서 다섯 번 맞을 때만
  let maybe = null;
  if (!run && !done && fix.driving && fix.kmh >= 30 && fix.road) {
    for (const sec of sections) {
      if (!nearBox(sec, fix, 40) || !sec.roads.includes(fix.road)) continue;
      const p = onSection(sec, fix);
      if (p && p.d <= 22 && p.s > 60 && p.s < sec.len - 200) { maybe = { id: sec.id, n: old.maybe?.id === sec.id ? old.maybe.n + 1 : 1, s: p.s }; break; }
    }
    if (maybe?.n >= 5) return { last, run: { id: maybe.id, t0: null, s: maybe.s, t: fix.t, away: false }, done: null };
  }
  return { last, run, done, maybe };
}

/** 화면에 보일 값. avg = 지금까지의 평균, aim = 넘었을 때 남은 길을 이 속도로 가면 끝에서 딱 맞는 속도(못 맞추면 0) */
export function sectionView(state, sections, now) {
  const { run, done } = state || {};
  if (done && now - done.at < DONE_MS) return { ended: true, limit: done.limit, avg: done.avg, over: done.avg > done.limit };
  const sec = run && !run.away && sections.find((x) => x.id === run.id);
  if (!sec) return null;
  const left = Math.max(0, sec.len - run.s);
  const base = { limit: sec.limit, left, part: run.s / sec.len, lost: now - run.t > 15_000, avg: null, over: false, aim: null };
  if (run.t0 == null) return base;
  const spent = run.t - run.t0;
  if (run.s < 100 || spent < 3000) return { ...base, fresh: true };
  const avg = kmh(run.s, spent);
  const over = avg > sec.limit;
  const rest = (sec.len / sec.limit) * 3600 - spent; // 제한 속도로 달릴 때 쓸 수 있는 시간에서 이미 쓴 시간을 뺀 것(ms)
  const aim = over && rest > 0 ? Math.floor(kmh(left, rest)) : 0;
  return { ...base, avg, over, aim: over ? (aim >= 30 ? aim : 0) : null };
}
