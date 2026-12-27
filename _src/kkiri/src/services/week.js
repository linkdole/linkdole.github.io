import { addDays, dayKey, dayStart } from './time.js';

const cache = new Map(); // 같은 화면을 다시 열 때 저장소를 또 읽지 않는다
const KEEP_MS = 15 * 60_000;
const once = (key, make) => {
  const old = cache.get(key);
  if (old && Date.now() - old.at < KEEP_MS) return old.value;
  const value = make();
  cache.set(key, { at: Date.now(), value });
  value.catch(() => cache.delete(key));
  return value;
};

/** 한 사람의 최근 7일 경로 */
export const weekTrack = (store, gid, id) => once(`${gid}:${id}`, async () => {
  const today = dayStart(Date.now());
  const days = Array.from({ length: 7 }, (_, i) => dayKey(addDays(today, -i)));
  return Object.values(await store.readTracks(gid, id, days)).flat().sort((a, b) => a.t - b.t);
});
/** 최근 7일 알림 기록 */
export const weekEvents = (store, gid) => once(`${gid}:events`, () => new Promise((resolve, reject) => {
  let stop = null;
  let done = false;
  stop = store.subscribeEvents(gid, { from: addDays(dayStart(Date.now()), -6), max: 1000 }, (list) => { done = true; stop?.(); resolve(list); }, reject);
  if (done) stop?.();
}));
