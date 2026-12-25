/** '곧 도착'·'다른 도시 도착' 기록을 보안 규칙이 받는 모양(msg)으로. 웹과 네이티브가 함께 쓴다 */
export const packNear = (ev) => (ev.type === 'near' ? { ...ev, type: 'msg', kind: 'near', text: `${ev.placeName} 곧 도착` }
  : ev.type === 'city' ? { ...ev, type: 'msg', kind: 'city', text: `${ev.from} → ${ev.to} 도착`.slice(0, 40) } : ev);
/** 읽을 때 원래 종류로 */
export const unpack = (e) => (e.type === 'msg' && (e.kind === 'near' || e.kind === 'city') ? { ...e, type: e.kind } : e);
