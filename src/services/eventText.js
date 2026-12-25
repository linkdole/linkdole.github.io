import { KINDS, wantsAlert } from './alerts.js';

/** 이력·토스트에 쓰는 한 줄 문장 */
export function eventText(e) {
  switch (e.type) {
    case 'arrive': return `${e.nickname} · ${e.placeName} 도착`;
    case 'near': return `${e.nickname} · ${e.placeName} 곧 도착`;
    case 'leave': return `${e.nickname} · ${e.placeName}에서 출발`;
    case 'city': return `${e.nickname} · ${e.from} → ${e.to} 도착`;
    case 'msg': return e.toName ? `${e.nickname} → ${e.toName}: ${e.text}` : `${e.nickname}: ${e.text}`;
    case 'sos': return `${e.nickname} · SOS 긴급 호출`;
    case 'sosEnd': return `${e.nickname} · SOS 해제`;
    default: return e.nickname;
  }
}
/** 이 알림을 나에게 토스트로 띄울지. alerts 는 내가 이 그룹에서 고른 장소별 알림 */
export function shouldToast(e, uid, alerts) {
  if (KINDS[e.type]) return wantsAlert(alerts, e, uid);
  if (e.type === 'city') return true;
  if (e.uid === uid) return false;
  if (e.type === 'msg') return !e.to || e.to === uid;
  return e.type === 'sosEnd'; // SOS 자체는 전용 빨간 창으로 띄운다
}
