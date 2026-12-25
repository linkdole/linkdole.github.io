/**
 * 장소마다 누구의 무엇을 알림으로 받을지. 나만의 설정이라 내 그룹 목록 문서(users/{uid}/groups/{gid}.alerts)에 둔다.
 *   alerts = { [placeId]: { on: true, who: { [uid]: 'nio' } } }   n 곧 도착, i 도착, o 출발
 * 고르지 않은 사람은 도착·출발만 받는다. (안드로이드 Inbox.java 에도 같은 규칙이 있다)
 */
export const KINDS = { near: 'n', arrive: 'i', leave: 'o' };
export const DEFAULT_WHO = 'io';

export const alertOf = (alerts, place) => ({ on: alerts?.[place.id]?.on ?? place.notify !== false, who: alerts?.[place.id]?.who || {} });
export const whoOf = (alert, uid) => alert.who[uid] ?? DEFAULT_WHO;

export function wantsAlert(alerts, e, uid) {
  const mine = alerts?.[e.placeId];
  if (!(mine?.on ?? Boolean(e.notify))) return false;
  if (e.uid === uid) return e.type !== 'near';
  return (mine?.who?.[e.uid] ?? DEFAULT_WHO).includes(KINDS[e.type]);
}

export function toggleWho(alert, uid, kind) {
  const now = whoOf(alert, uid);
  const next = now.includes(kind) ? now.replace(kind, '') : [...'nio'].filter((k) => k === kind || now.includes(k)).join('');
  return { ...alert, who: { ...alert.who, [uid]: next } };
}
