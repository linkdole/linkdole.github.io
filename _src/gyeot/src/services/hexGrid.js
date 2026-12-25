import { distanceM } from './geo.js';

/** 다녀온 동네를 칠하는 육각형 칸 (한 변 약 130m) */
const S = 130;
const KY = 110_540;
const KX = 111_320 * Math.cos((36 * Math.PI) / 180);
const R3 = Math.sqrt(3);

export function cellOf({ lat, lng }) {
  const x = lng * KX;
  const y = lat * KY;
  const fq = ((R3 / 3) * x - y / 3) / S;
  const fr = ((2 / 3) * y) / S;
  let q = Math.round(fq);
  let r = Math.round(fr);
  const s = Math.round(-fq - fr);
  const dq = Math.abs(q - fq);
  const dr = Math.abs(r - fr);
  const ds = Math.abs(s + fq + fr);
  if (dq > dr && dq > ds) q = -r - s;
  else if (dr > ds) r = -q - s;
  return `${q},${r}`;
}

export function cellRing(key) {
  const [q, r] = key.split(',').map(Number);
  const cx = S * R3 * (q + r / 2);
  const cy = S * 1.5 * r;
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return [(cy + S * Math.sin(a)) / KY, (cx + S * Math.cos(a)) / KX];
  });
}

/** 두 지점 사이에 지나간 칸들. 너무 멀면(GPS 끊김) 도착한 칸만 */
export function cellsBetween(a, b) {
  const d = a ? distanceM(a, b) : 0;
  if (!a || d > 3000) return [cellOf(b)];
  const steps = Math.max(1, Math.ceil(d / 50));
  const out = new Set();
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    out.add(cellOf({ lat: a.lat + (b.lat - a.lat) * k, lng: a.lng + (b.lng - a.lng) * k }));
  }
  return [...out];
}

export const CELL_KM2 = ((3 * R3) / 2) * S * S / 1e6;

const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
/** 칸 묶음의 바깥 테두리만 (안쪽 선은 뺀다) → [[점, 점], ...] */
export function outline(cells) {
  const set = new Set(cells);
  const edges = [];
  for (const key of set) {
    const [q, r] = key.split(',').map(Number);
    const ring = cellRing(key);
    DIRS.forEach(([dq, dr], i) => {
      if (!set.has(`${q + dq},${r + dr}`)) edges.push([ring[i], ring[(i + 1) % 6]]);
    });
  }
  return edges;
}
