import { distanceM } from './geo.js';
import { readTile, TILE_BASE } from './roadLimit.js';

/** 가족이 찍은 시작점과 끝점을 실제 도로로 잇는다. 도로 자료의 길 토막은 가는 방향대로 적혀 있고, 이어지는 토막은 끝점이 같다 */
const SNAP = 60;
const M = 111_195;
const key = (p) => `${Math.round(p.lng * 1e5)}_${Math.round(p.lat * 1e5)}`;
const lengthOf = (pts) => pts.reduce((a, p, i) => (i ? a + distanceM(pts[i - 1], p) : 0), 0);

function snap(pts, at) {
  const kx = M * Math.cos((at.lat * Math.PI) / 180);
  let [best, run] = [null, 0];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = [(pts[i - 1].lng - at.lng) * kx, (pts[i - 1].lat - at.lat) * M];
    const [dx, dy] = [(pts[i].lng - pts[i - 1].lng) * kx, (pts[i].lat - pts[i - 1].lat) * M];
    const len = Math.hypot(dx, dy);
    if (!len) continue;
    const k = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (len * len)));
    const d = Math.hypot(ax + dx * k, ay + dy * k);
    if (!best || d < best.d) best = { d, s: run + len * k, i, p: { lng: pts[i - 1].lng + (pts[i].lng - pts[i - 1].lng) * k, lat: pts[i - 1].lat + (pts[i].lat - pts[i - 1].lat) * k } };
    run += len;
  }
  return best;
}
const angle = (a, b) => Math.atan2((b.lng - a.lng) * Math.cos((a.lat * Math.PI) / 180), b.lat - a.lat);
const cosTurn = (a, b) => Math.cos(angle(a.at(-2), a.at(-1)) - angle(b[0], b[1]));

/** @returns {{ pts, len, roads, name } | null} (순수 함수) links = readTile 이 준 토막들 */
export function routeSection(links, from, to, most = 30_000) {
  const seen = new Set();
  const all = [];
  for (const l of links) {
    if (l.pts.length < 2) continue;
    const id = `${key(l.pts[0])}.${key(l.pts.at(-1))}.${l.pts.length}.${key(l.pts[Math.floor(l.pts.length / 2)])}`;
    if (!seen.has(id)) { seen.add(id); all.push({ ...l, len: lengthOf(l.pts) }); }
  }
  const after = new Map();
  for (const l of all) { const k = key(l.pts[0]); if (!after.has(k)) after.set(k, []); after.get(k).push(l); }
  const near = (l, at) => { const y = SNAP / M; const x = y / Math.cos((at.lat * Math.PI) / 180); return at.lng > l.box[0] - x && at.lng < l.box[2] + x && at.lat > l.box[1] - y && at.lat < l.box[3] + y; };
  const goals = new Map();
  for (const l of all) if (near(l, to)) { const s = snap(l.pts, to); if (s.d <= SNAP) goals.set(l, s); }
  let best = null;
  for (const first of all) {
    if (!near(first, from)) continue;
    const s0 = snap(first.pts, from);
    if (s0.d > SNAP) continue;
    const cost = new Map([[first, first.len - s0.s]]);
    const back = new Map();
    const heap = [[first.len - s0.s, first]];
    const done = new Set();
    const g0 = goals.get(first);
    if (g0 && g0.s - s0.s > 300 && (!best || s0.d * 4 + g0.d * 4 + g0.s - s0.s < best.cost)) best = { cost: s0.d * 4 + g0.d * 4 + g0.s - s0.s, path: [first], s0, s1: g0 };
    while (heap.length) {
      // 작은 것부터 꺼낸다 (이진 더미)
      const [c, l] = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ;) { let m = i; for (const j of [2 * i + 1, 2 * i + 2]) if (j < heap.length && heap[j][0] < heap[m][0]) m = j; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; }
      }
      if (done.has(l) || c > most * 1.5 || (best && c > best.cost)) continue;
      done.add(l);
      for (const n of after.get(key(l.pts.at(-1))) || []) {
        if (done.has(n) || key(n.pts.at(-1)) === key(l.pts[0])) continue;
        const cos = cosTurn(l.pts, n.pts);
        if (cos < 0) continue;
        const f = (n.road && n.road === first.road ? 1 : 2) + (cos > 0.8 ? 0 : 0.5);
        const g = goals.get(n);
        if (g && g.s > 0) {
          const total = c + g.s * f + (g.d + s0.d) * 4;
          if (!best || total < best.cost) { const path = [n]; for (let x = l; x; x = back.get(x)) path.push(x); best = { cost: total, path: path.reverse(), s0, s1: g }; }
        }
        const nc = c + n.len * f;
        if (nc < (cost.get(n) ?? Infinity)) {
          cost.set(n, nc); back.set(n, l); heap.push([nc, n]);
          for (let i = heap.length - 1; i > 0;) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; }
        }
      }
    }
  }
  if (!best) return null;
  const { path, s0, s1 } = best;
  const pts = path.flatMap((l, i) => {
    const a = i === 0 ? s0.i : 0;
    const b = i === path.length - 1 ? s1.i : l.pts.length;
    return [...(i === 0 ? [s0.p] : []), ...l.pts.slice(a, b), ...(i === path.length - 1 ? [s1.p] : [])];
  }).filter((p, i, list) => !i || key(p) !== key(list[i - 1]));
  const len = lengthOf(pts);
  if (len > most) return null;
  const roads = [...new Set(path.map((l) => l.road).filter(Boolean))];
  const limits = path.filter((l) => l.sure && l.limit).sort((a, b) => b.len - a.len);
  return { pts, len: Math.round(len), roads, name: path[0].road || roads[0] || '', limit: limits[0]?.limit || 0 };
}

/** 두 점 둘레의 도로 자료를 받아 잇는다 */
export async function findSection(from, to, load = (x, y) => fetch(`${TILE_BASE}${x}_${y}.txt`).then((r) => (r.ok ? r.text() : r.status === 404 ? '' : Promise.reject(new Error(r.status))))) {
  if (distanceM(from, to) > 25_000) return null;
  const range = (a, b) => { const out = []; for (let i = Math.floor((Math.min(a, b) - 0.02) * 10); i <= Math.floor((Math.max(a, b) + 0.02) * 10); i++) out.push(i); return out; };
  const jobs = range(from.lng, to.lng).flatMap((x) => range(from.lat, to.lat).map(async (y) => readTile((await load(x, y)) || '', x, y)));
  return routeSection((await Promise.all(jobs)).flat(), from, to);
}
