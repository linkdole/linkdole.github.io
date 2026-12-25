/** '곧 도착' 기록을 보안 규칙이 받는 모양(msg)으로. 웹과 네이티브가 함께 쓴다 */
export const packNear = (ev) => (ev.type === 'near' ? { ...ev, type: 'msg', kind: 'near', text: `${ev.placeName} 곧 도착` } : ev);
