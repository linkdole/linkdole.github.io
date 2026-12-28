/** Firestore REST 문서 → 보통 객체 */
export function plain(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('mapValue' in v) return fieldsOf(v.mapValue);
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain);
  return null;
}
export const fieldsOf = (doc) => Object.fromEntries(Object.entries(doc?.fields || {}).map(([k, v]) => [k, plain(v)]));

/** 이 장소에서 이 사람의 알림을 골랐는지. 앱의 src/services/alerts.js wantsAlert 와 같은 규칙 */
function wants(e, alerts, kind) {
  const mine = alerts?.[e.placeId];
  const on = mine?.on ?? Boolean(e.notify);
  return on && (mine?.who?.[e.uid] ?? 'io').includes(kind);
}

/** uid 에게 보낼 한 줄. 알릴 것이 아니면 null */
export function lineFor(e, uid, alerts) {
  if (e.uid === uid || alerts?.blocked?.includes?.(e.uid)) return null; // 내가 한 일, 내가 차단한 사람
  switch (e.type) {
    case 'arrive': return wants(e, alerts, 'i') ? `${e.nickname} · ${e.placeName} 도착` : null;
    case 'leave': return wants(e, alerts, 'o') ? `${e.nickname} · ${e.placeName}에서 출발` : null;
    case 'msg':
      if (e.kind === 'near') return wants(e, alerts, 'n') ? `${e.nickname} · ${e.placeName} 곧 도착` : null;
      if (e.kind === 'city') return `${e.nickname} · ${e.text}`;
      return !e.to || e.to === uid ? `${e.nickname}: ${readable(e.text)}` : null;
    case 'sos': return `${e.nickname} 긴급 호출! 눌러서 위치를 확인하세요`;
    case 'sosEnd': return `${e.nickname} SOS를 해제했습니다`;
    default: return null;
  }
}

/** 그림 이모티콘은 '[안녕!|nhi]' 처럼 저장되므로 알림에는 말만 보여 준다 */
const readable = (t) => String(t || '').replace(/^\[([^\]|]+)\|[a-z0-9]+\]/, '$1');

export function payload(e, line, group, gid) {
  const sos = e.type === 'sos';
  return {
    aps: {
      alert: { title: sos ? `SOS · ${group}` : group, body: line },
      sound: sos ? 'kkiri-sos.wav' : 'default',
      'thread-id': gid,
      'interruption-level': sos ? 'time-sensitive' : 'active',
    },
    gid,
    uid: e.uid,
  };
}
