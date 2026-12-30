import { distanceM } from './geo.js';
import { readTile, TILE_BASE } from './roadLimit.js';

/**
 * 띄엄띄엄 저장된 자동차 경로를 도로 모양에 맞춘다. 길 찾기 서버에 위치를 보내지 않고, 제한 속도용 전국 도로 자료로 폰 안에서 잇는다.
 * 점마다 가까운 도로 몇 개를 후보로 두고, '점에서 가깝고 돌아가지 않는' 길이 이어지는 쪽을 고른다. 못 찾은 구간은 곧은 선 그대로 둔다.
 */
const CAR = 15; // 이보다 느리면 걷기로 보고 그대로 둔다
const NEAR = 38;
const LONG = 6000; // 이보다 멀리 끊긴 사이는 어느 길로 갔는지 알 수 없다
const M = 111_195;

const keyOf = (p) => `${Math.round(p.lng * 1e5)},${Math.round(p.lat * 1e5)}`;
/** 도로 줄들을 이어지는 그물로. 길은 그려진 방향으로만 간다 */
export function makeNet(links) {
  const out = new Map();
  const list = [];
  const seen = new Set();
  const cells = new Map();
  for (const { pts } of links) {
    if (pts.length < 2) continue;
    const [from, to, mid] = [keyOf(pts[0]), keyOf(pts.at(-1)), keyOf(pts[pts.length >> 1])];
    const id = `${from}|${mid}|${to}|${pts.length}`;
    if (seen.has(id)) continue; // 칸 경계의 길은 두 칸에 다 있다
    seen.add(id);
    const acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + distanceM(pts[i - 1], pts[i]));
    const link = { pts, acc, len: acc.at(-1), from, to };
    list.push(link);
    if (!out.has(from)) out.set(from, []);
    out.get(from).push(link);
    for (let i = 1; i < pts.length; i++) {
      // 약 220m 칸으로 찾기 쉽게 나눠 둔다
      const [a, b] = [pts[i - 1], pts[i]];
      for (let x = Math.floor(Math.min(a.lng, b.lng) * 500); x <= Math.floor(Math.max(a.lng, b.lng) * 500); x++) {
        for (let y = Math.floor(Math.min(a.lat, b.lat) * 500); y <= Math.floor(Math.max(a.lat, b.lat) * 500); y++) {
          const k = `${x},${y}`;
          if (!cells.has(k)) cells.set(k, new Set());
          cells.get(k).add(link);
        }
      }
    }
  }
  return { out, list, cells };
}
/** 점에서 가까운 도로 후보: [{ link, at(도로를 따라 m), d, p }] */
function nearby(net, p) {
  const kx = M * Math.cos((p.lat * Math.PI) / 180);
  const [cx, cy] = [Math.floor(p.lng * 500), Math.floor(p.lat * 500)];
  const seen = new Set();
  const found = [];
  for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const link of net.cells.get(`${x},${y}`) || []) {
    if (seen.has(link)) continue;
    seen.add(link);
    let best = null;
    for (let i = 1; i < link.pts.length; i++) {
      const [a, b] = [link.pts[i - 1], link.pts[i]];
      const [ax, ay, dx, dy] = [(a.lng - p.lng) * kx, (a.lat - p.lat) * M, (b.lng - a.lng) * kx, (b.lat - a.lat) * M];
      const len = dx * dx + dy * dy;
      const k = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
      const d = Math.hypot(ax + dx * k, ay + dy * k);
      if (d <= NEAR && (!best || d < best.d)) best = { link, d, at: link.acc[i - 1] + (link.acc[i] - link.acc[i - 1]) * k, p: { lng: a.lng + (b.lng - a.lng) * k, lat: a.lat + (b.lat - a.lat) * k } };
    }
    if (best) found.push(best);
  }
  return found.sort((a, b) => a.d - b.d).slice(0, 6);
}
/** 한 후보에서 다음 점의 후보들까지 가는 길. 넘지 않을 길이(most) 안에서만 찾는다 */
function reach(net, a, targets, most) {
  const res = targets.map((b) => (b.link === a.link && b.at >= a.at - 12 ? { len: Math.max(0, b.at - a.at), via: [] } : null));
  const dist = new Map([[a.link.to, a.link.len - a.at]]);
  const prev = new Map();
  const open = [[a.link.len - a.at, a.link.to]];
  const done = new Set();
  while (open.length) {
    let m = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i;
    const [[d, node]] = open.splice(m, 1);
    if (done.has(node) || d > most) continue;
    done.add(node);
    targets.forEach((b, i) => {
      if (b.link.from !== node || d + b.at > most || (res[i] && res[i].len <= d + b.at)) return;
      const via = [];
      for (let n = node; prev.has(n); n = prev.get(n).from) via.unshift(prev.get(n));
      res[i] = { len: d + b.at, via };
    });
    for (const link of net.out.get(node) || []) {
      const nd = d + link.len;
      if (nd <= most && nd < (dist.get(link.to) ?? Infinity)) { dist.set(link.to, nd); prev.set(link.to, link); open.push([nd, link.to]); }
    }
  }
  return res;
}
const slice = (link, a, b) => link.pts.filter((_, i) => link.acc[i] > a + 1 && link.acc[i] < b - 1);

/** 자동차 구간의 점 사이에 도로 모양의 점을 끼워 넣는다 (순수 함수). 때(t)와 속도(v)도 고르게 나눠 준다 */
export function shapeTrack(points, net) {
  const out = [];
  let chain = [];   // [{ p, cand, cost[], back[], path[][] }]
  const flush = () => {
    if (!chain.length) return;
    let j = chain.at(-1).cost.indexOf(Math.min(...chain.at(-1).cost));
    const pick = [];
    for (let i = chain.length - 1; i >= 0; i--) { pick[i] = j; j = chain[i].back?.[j]; }
    chain.forEach((c, i) => {
      const me = c.cand[pick[i]];
      const at = { ...c.p, ...me.p };
      if (i) {
        const was = chain[i - 1].cand[pick[i - 1]];
        const way = c.path[pick[i - 1]][pick[i]];
        const mid = !way.via.length && was.link === me.link ? slice(me.link, was.at, me.at) : [...slice(was.link, was.at, was.link.len), was.link.pts.at(-1), ...way.via.flatMap((l) => l.pts.slice(1)), ...slice(me.link, 0, me.at)];
        const last = out.at(-1);
        let run = 0;
        const steps = mid.map((q, k) => { run += distanceM(k ? mid[k - 1] : last, q); return run; });
        const all = run + (mid.length ? distanceM(mid.at(-1), at) : 0) || 1;
        mid.forEach((q, k) => out.push({ t: Math.round(last.t + (c.p.t - last.t) * (steps[k] / all)), lat: q.lat, lng: q.lng, v: c.p.v, s: c.p.s }));
      }
      out.push(at);
    });
    chain = [];
  };
  points.forEach((p, i) => {
    const fast = (p.v || 0) >= CAR || (points[i + 1]?.v || 0) >= CAR || (points[i - 1]?.v || 0) >= CAR;
    const cand = fast ? nearby(net, p) : [];
    if (!cand.length) { flush(); out.push(p); return; }
    const last = chain.at(-1);
    if (last) {
      const direct = distanceM(last.p, p);
      const most = direct * 1.7 + 180;
      if (direct <= LONG && p.t - last.p.t < 20 * 60_000) {
        const path = last.cand.map((a) => reach(net, a, cand, most));
        const cost = cand.map(() => Infinity);
        const back = cand.map(() => 0);
        cand.forEach((b, j) => last.cand.forEach((_, k) => {
          const way = path[k][j];
          if (!way) return;
          const c = last.cost[k] + Math.abs(way.len - direct) / 12 + (b.d / 9) ** 2;
          if (c < cost[j]) { cost[j] = c; back[j] = k; }
        }));
        if (cost.some(Number.isFinite)) { chain.push({ p, cand, cost, back, path }); return; }
      }
      flush();
    }
    chain = [{ p, cand, cost: cand.map((c) => (c.d / 9) ** 2) }];
  });
  flush();
  return out;
}

const tiles = new Map();
const load = (x, y) => {
  const key = `${x}_${y}`;
  if (!tiles.has(key)) {
    tiles.set(key, fetch(`${TILE_BASE}${key}.txt`).then((r) => (r.ok ? r.text() : r.status === 404 ? '' : Promise.reject(new Error(r.status)))).then((t) => (t ? readTile(t, x, y) : [])));
    tiles.get(key).catch(() => tiles.delete(key));
    if (tiles.size > 24) tiles.delete(tiles.keys().next().value);
  }
  return tiles.get(key);
};
const MOST_TILES = 40;
/** 경로 둘레의 도로만 받아 맞춘다. 도로 자료가 없는 나라이거나 인터넷이 없으면 원래 경로 */
export async function onRoads(points) {
  const need = new Set();
  points.forEach((p, i) => { if (p.lat > 33 && p.lat < 39 && p.lng > 124 && p.lng < 132 && Math.max(p.v || 0, points[i + 1]?.v || 0, points[i - 1]?.v || 0) >= CAR) need.add(`${Math.floor(p.lng * 10)}_${Math.floor(p.lat * 10)}`); });
  if (!need.size || need.size > MOST_TILES) return points;
  const got = await Promise.all([...need].map((k) => load(...k.split('_').map(Number))));
  // 지나간 자리 둘레(약 1km 칸)의 길만 남긴다
  const spots = new Set();
  points.forEach((p) => { for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) spots.add(`${Math.floor(p.lng * 100) + x},${Math.floor(p.lat * 100) + y}`); });
  const close = (l) => { for (let x = Math.floor(l.box[0] * 100); x <= Math.floor(l.box[2] * 100); x++) for (let y = Math.floor(l.box[1] * 100); y <= Math.floor(l.box[3] * 100); y++) if (spots.has(`${x},${y}`)) return true; return false; };
  return shapeTrack(points, makeNet(got.flat().filter(close)));
}
