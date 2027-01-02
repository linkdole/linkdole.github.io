import { distanceM } from './geo.js';

const HOLD_MS = 25_000; // 이만큼 한자리에 있으면 그 자리를 붙잡는다
const LOOK_MS = 60_000; // 걷는 중인지는 이만큼 거슬러 보고 판단한다
const SHOWN_M = 6; // 붙잡은 동안 평균이 이보다 덜 옮겨 가면 화면의 자리는 그대로 둔다

/**
 * 최근 1분 동안 한쪽으로 꾸준히 나아갔는지. 제자리에서 튀는 값은 멀어져도 갔다 왔다 해서 걸러진다.
 * 이것이 없으면 GPS 가 흐린 골목에서 걷는 사람을 '제자리'로 붙잡아 얼굴이 뒤처진다.
 */
function walking(hist, bar) {
  const span = hist[hist.length - 1].t - hist[0].t;
  if (hist.length < 4 || span < 24_000) return false;
  const parts = [0, 0, 0, 0].map(() => ({ lat: 0, lng: 0, n: 0 }));
  hist.forEach((h) => {
    const p = parts[Math.min(3, Math.floor(((h.t - hist[0].t) / span) * 4))];
    p.lat += h.lat; p.lng += h.lng; p.n += 1;
  });
  if (parts.some((p) => !p.n)) return false;
  const c = parts.map((p) => ({ lat: p.lat / p.n, lng: p.lng / p.n }));
  const total = distanceM(c[0], c[3]);
  if (total < bar) return false;
  const kx = Math.cos((c[0].lat * Math.PI) / 180) ** 2;
  const [vy, vx] = [c[3].lat - c[0].lat, c[3].lng - c[0].lng];
  const all = vy * vy + vx * vx * kx;
  return [1, 2, 3].every((i) => ((c[i].lat - c[i - 1].lat) * vy + (c[i].lng - c[i - 1].lng) * vx * kx) / all > 0.12);
}

const RODE_MS = 120_000; // 방금까지 차를 탔으면 신호등에서 다시 출발할 때 바로 믿는다
const AGAIN_MS = 30 * 60_000; // 오래 섰던 차도 위성이 또렷하고 걷기보다 빠르면(9km/h) 다시 출발한 것으로 본다. 건물 안에서 잘못 잡히는 속도는 5km/h 를 넘지 않는다
const rodeJustNow = (prev, now, kmh, acc) => Boolean(prev && prev.rode) && now - prev.rode < (kmh >= 9 && acc <= 20 ? AGAIN_MS : RODE_MS);

/**
 * 폰이 말하는 속도가 진짜인지, 실제로 옮겨 간 거리로 확인한다.
 * 건물 안에서는 가만히 있어도 속도가 잡히고 자리가 한 번씩 껑충 뛴다. 이어서 한쪽으로 나아갔을 때만 믿는다.
 */
function truly(prev, old, fix, kmh, hist) {
  const now = fix.time || 0;
  const acc = Math.max(4, fix.accuracy || 50);
  const v = kmh / 3.6;
  const fast = kmh >= 15;
  const list = old.filter((h) => now - h.t >= 2000);
  // 견줄 것이 없을 때(막 켰을 때)는 하늘이 잘 보이는 차만 믿는다
  if (!list.length || now - list[0].t < 5000) return fast && acc <= 12;
  const near = list[list.length - 1];
  const gone = (a, b, sec) => distanceM(a, b) >= v * sec * 0.3;
  // 드문드문 받는 때(앱이 닫혀 있을 때)는 지난번 자리에서 옮겨 간 거리로 본다
  if (now - near.t > 12_000) return distanceM(near, fix) > Math.max(10, acc) && (!fast || gone(near, fix, Math.min(20, (now - near.t) / 1000)));
  const back = list.find((h) => now - h.t <= (fast ? 13_000 : 22_000)) || near;
  const mid = list.reduce((m, h) => (Math.abs(h.t - (back.t + now) / 2) < Math.abs(m.t - (back.t + now) / 2) ? h : m), near);
  if (kmh >= 8 && acc <= 30 && rodeJustNow(prev, now, kmh, acc) && distanceM(near, fix) >= Math.max(5, acc * 0.4) && gone(near, fix, (now - near.t) / 1000)) return true;
  if (back === mid || (!fast && now - back.t < 9000)) return false;
  if (!fast && walking(hist, Math.max(20, acc * 1.2))) return true; // 하늘이 좁은 골목: 1분 동안 꾸준히 나아갔다
  const total = distanceM(back, fix);
  if (total < Math.max(8, acc * 0.9) || !gone(back, fix, (now - back.t) / 1000)) return false;
  // 한 번에 껑충 뛴 것이 아니라 앞뒤로 고르게 나아갔는지
  const kx = Math.cos((fix.lat * Math.PI) / 180) ** 2;
  const [vy, vx] = [fix.lat - back.lat, fix.lng - back.lng];
  const part = ((mid.lat - back.lat) * vy + (mid.lng - back.lng) * vx * kx) / (vy * vy + vx * vx * kx);
  return part > 0.12 && part < 0.88;
}

/**
 * 가만히 있을 때 GPS 가 이리저리 튀는 것을 잡아 준다 (순수 함수. 앱이 닫혀 있을 때도 같은 것을 쓴다).
 * 실내에서는 가만히 있어도 1~5km/h 로 잡히므로 속도를 믿지 않고, 한자리에 25초 있으면 붙잡는다(held).
 * 붙잡은 뒤에는 벗어난 값이 이어지면서 점점 멀어지거나, 차 속도로 벗어날 때만 놓아 준다.
 * @param prev  앞서 돌려준 state (없으면 null)
 * @returns { state, lat, lng, accuracy, held, real }  held 이거나 real 이 아니면 속도·상태는 정지로 본다
 */
export function steady(prev, fix, speedKmh) {
  const now = fix.time || 0;
  const old = ((prev && prev.hist) || []).filter((h) => h.t < now && now - h.t <= LOOK_MS);
  const hist = old.length && now - old[old.length - 1].t < 3000 ? old : [...old, { lat: fix.lat, lng: fix.lng, t: now, a: Math.round(Math.max(4, fix.accuracy || 50)) }];
  const spot = settle(prev, fix, speedKmh, hist);
  const real = !spot.held && truly(prev, old, fix, speedKmh, hist);
  const rode = real && speedKmh >= 15 ? now : (prev && prev.rode) || 0;
  return { ...spot, real, state: { ...spot.state, hist, rode } };
}

function settle(prev, fix, speedKmh, hist) {
  const acc = Math.max(4, fix.accuracy || 50);
  const w = 1 / (acc * acc);
  const now = fix.time || 0;
  const slow = speedKmh < (acc > 20 ? 3 : 1.5);
  const start = { state: { lat: fix.lat, lng: fix.lng, w, best: acc, since: now, odd: 0 }, lat: fix.lat, lng: fix.lng, accuracy: fix.accuracy, held: false };
  // 한참 앉아 있던 자리는 더 뚜렷하게 나아가야 놓아 준다
  const usual = hist.reduce((n, h) => n + h.a, 0) / hist.length;
  const long = prev && now - (prev.since || now) > 90_000;
  if (!prev || (speedKmh >= 1.5 && walking(hist, Math.max(25, usual * (long ? 2.6 : 1.6))))) return start;
  // 신호에 섰다가 출발하는 차: 붙잡아 두면 수십 m 뒤에 한 번에 건너뛰므로, 움직이기 시작하면 바로 놓아 준다
  if (speedKmh >= 5 && acc <= 30 && rodeJustNow(prev, now, speedKmh, acc) && distanceM(prev, fix) >= Math.max(5, acc * 0.4)) return start;
  const since = prev.since === undefined ? now : prev.since;
  const held = Boolean(prev.show) || now - since >= HOLD_MS;
  const d = distanceM(prev, fix);
  const reach = Math.max(15, Math.min(60, acc * 1.5), Math.min(60, acc + prev.best));
  const show = prev.show || { lat: prev.lat, lng: prev.lng };

  if (d > reach) {
    if (!held && !slow) return start;
    const odd = prev.odd + 1;
    const from = prev.odd ? prev.from : d;
    const at = prev.odd ? prev.at : now;
    const gone = (speedKmh >= 15 && acc <= 30) || d > 100 + acc * 3 // 차로 떠났거나 아주 멀다
      || (odd >= 3 && d > reach * 2.5) || (odd >= 6 && (d >= from + 14 || now - at >= 40_000)); // 이어지면서 멀어지거나, 오래 벗어나 있다
    if (gone) return start;
    return { state: { ...prev, since, odd, from, at }, ...(held ? show : { lat: prev.lat, lng: prev.lng }), accuracy: prev.best, held };
  }
  const k = w / (prev.w + w);
  const next = {
    lat: prev.lat + (fix.lat - prev.lat) * k, lng: prev.lng + (fix.lng - prev.lng) * k,
    w: Math.min(prev.w + w, 60 * w, 1 / 4), best: Math.min(prev.best, acc), since, odd: 0,
  };
  if (held) {
    next.show = distanceM(show, next) > SHOWN_M ? { lat: next.lat, lng: next.lng } : show;
    return { state: next, ...next.show, accuracy: next.best, held: true };
  }
  // 아직 25초가 안 됐는데 속도가 있으면 걷기 시작한 것일 수 있으니 실제 값을 보여 준다
  return slow ? { state: next, lat: next.lat, lng: next.lng, accuracy: next.best, held: false } : { ...start, state: { ...prev, since, odd: 0 } };
}
