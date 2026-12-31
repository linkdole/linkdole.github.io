import { useSyncExternalStore } from 'react';
import { distanceM } from './geo.js';
import { roadLimit, TILE_BASE } from './roadLimit.js';
import { decode, makeSection, onSection, readSections, sectionStep, sectionView } from './sectionMath.js';
import { onSelfFix, selfFix } from './selfFix.js';

/** 구간단속을 화면과 상관없이 내 위치만 보고 잰다. 다른 화면을 봐도, 앱이 새로 열려도 끊기지 않는다 */
let [list, loose, family, familyKey] = [[], [], [], ''];
let asked = 0;
const seen = new Set();
const tell = () => seen.forEach((f) => f());
export function loadSections() {
  if (list.length || Date.now() - asked < 30_000) return;
  asked = Date.now();
  fetch(`${TILE_BASE}sections.txt`).then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.status)))).then((t) => { ({ list, loose } = readSections(t)); tell(); }).catch(() => {});
}
/** 가족이 넣은 구간 (pins 의 camsec) */
export function setFamilySections(pins) {
  const key = pins.map((p) => `${p.id}${p.at}`).join();
  if (key === familyKey) return;
  familyKey = key;
  family = pins.map((p) => { const pts = decode(p.sec.code); return makeSection({ id: p.id, limit: p.limit, len: p.sec.len, name: p.sec.name, roads: p.sec.roads, pts, family: true }); });
  tell();
}
export const sections = () => [...family, ...list];

const KEEP = 'kkiri:section';
let state = (() => { try { const s = JSON.parse(localStorage.getItem(KEEP)); return s && Date.now() - s.t < 30 * 60_000 && typeof s.id === 'string' ? { run: s } : null; } catch { return null; } })();
onSelfFix(() => {
  const f = selfFix();
  if (!f || !Number.isFinite(f.updatedAt)) return;
  const driving = f.status === 'vehicle';
  if (!driving && !state?.run) { state = null; return; }
  loadSections();
  if (!list.length && !family.length) return;
  const had = state?.run?.id;
  state = sectionStep(state, sections(), { lat: f.lat, lng: f.lng, heading: f.speedKmh >= 10 && Number.isFinite(f.heading) ? f.heading : undefined, t: f.updatedAt, kmh: f.speedKmh, accuracy: f.accuracy, driving, road: (driving && roadLimit(f)?.road) || '' });
  if (state.run || had) { try { if (state.run) localStorage.setItem(KEEP, JSON.stringify(state.run)); else localStorage.removeItem(KEEP); } catch { /* 새로 열면 처음부터 */ } }
});
export const sectionNow = (now) => sectionView(state, sections(), now);

const useSections = () => useSyncExternalStore((f) => { seen.add(f); return () => seen.delete(f); }, () => list.length + familyKey);
/** 화면 안의 구간 길들 */
export function useSectionsIn(box) {
  useSections();
  if (!box) return [];
  return sections().filter((s) => s.box[0] < box.east && s.box[2] > box.west && s.box[1] < box.north && s.box[3] > box.south);
}
/** 앞에 있는 카메라가 구간단속의 시작이나 끝인지. 'start' | 'end' | 'inside'(지금 재고 있는 구간의 끝) | null */
export function sectionPart(cam, loc) {
  if (state?.run && !state.run.away) {
    const sec = sections().find((s) => s.id === state.run.id);
    if (sec && distanceM(sec.pts.at(-1), cam) < 120) return 'inside';
  }
  const start = sections().find((s) => s.limit === cam.limit && distanceM(s.pts[0], cam) < 100 && (onSection(s, { lat: s.pts[0].lat, lng: s.pts[0].lng, heading: loc.heading }, 0, 1)?.d ?? 99) < 5);
  if (start) return 'start';
  const spot = loose.find((l) => l.limit === cam.limit && distanceM(l, cam) < 60);
  return spot ? (spot.end ? 'end' : 'start') : null;
}
