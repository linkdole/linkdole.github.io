/**
 * 새 위치가 끊기면 마지막 속도를 믿지 않는다. 폰은 멈추면 위치를 보내지 않아서 '29km/h' 가 그대로 남는다.
 * 내 폰(live)은 1초마다 오므로 금방, 가족은 올라오는 간격이 길어 넉넉히 기다린다.
 */
const WAIT = { live: 7000, vehicle: 25_000, walk: 45_000 };
const waitOf = (l) => (l.live ? WAIT.live : WAIT[l.status] || WAIT.walk);
const seen = (l) => l.fixAt ?? l.updatedAt;
const moving = (l) => l && l.status !== 'still' && l.speedKmh > 0;

/** 가족 폰이 건물 안에서 올린 느린 속도: 자리 오차가 크면 걷는 것인지 알 수 없으니 멈춘 것으로 본다 */
const blurry = (l) => !l.live && l.accuracy > 35 && l.speedKmh < 15;

export function stopOld(locations, now) {
  const out = { ...locations };
  for (const [id, l] of Object.entries(locations)) if (moving(l) && (blurry(l) || now - seen(l) >= waitOf(l))) out[id] = { ...l, speedKmh: 0, status: 'still', heading: null };
  return out;
}
/** 다음으로 멈춤이 되는 때까지 남은 시간. 기다릴 것이 없으면 null */
export function nextStop(locations, now) {
  const left = Object.values(locations).filter(moving).map((l) => waitOf(l) - (now - seen(l))).filter((ms) => ms > 0);
  return left.length ? Math.min(...left) : null;
}
/** 한 차에 탄 가족의 자리와 속도: 내 폰이 살아 있으면 내 것, 아니면 가장 새것 */
export const leadOf = (list) => [...list].sort((a, b) => Boolean(b.live) - Boolean(a.live) || b.updatedAt - a.updatedAt)[0];
