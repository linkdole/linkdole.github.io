import { distanceM } from './geo.js';

const FAR_M = 300; // 이보다 멀어야 '떨어져 있음'. 같이 있을 때 GPS 가 어긋나는 거리보다 넉넉히 크다
const FAR_MS = 5 * 60_000; // 한 번 튄 값에 속지 않게, 이만큼 간격을 두고 거듭 멀어야 한다
const CLOSE_MS = 20_000; // 스쳐 지나간 것은 만남이 아니다

/**
 * 떨어져 있던 가족과 정말 만났는지 (순수 함수).
 * 300m(두 폰의 GPS 오차는 더 봐줌) 넘게 5분 넘게 떨어져 있던 것을 본 뒤, 20초 넘게 같이 있을 때만 만남이다.
 * @param state   { [id]: { far: 멀어진 것을 처음 본 때, apart: 정말 떨어짐, close: 같이 있기 시작한 때 } }
 * @param others  [{ id, loc }] 위치가 오래되지 않은 사람만
 * @param withMe  지금 나와 같이 있는 사람 id 들
 * @returns { state, met: [id], wait: 20초를 채우는 중 }
 */
export function meeting(state, me, others, withMe, now) {
  const next = { ...state };
  const met = [];
  let wait = false;
  for (const { id, loc } of others) {
    const was = state[id] || {};
    if (withMe.includes(id)) {
      const close = was.close || now;
      if (was.apart && now - close >= CLOSE_MS) { met.push(id); next[id] = { close }; }
      else { wait ||= Boolean(was.apart); next[id] = { close, ...(was.apart && { apart: true }) }; }
      continue;
    }
    const slack = Math.min(500, (me.accuracy || 0) + (loc.accuracy || 0));
    if (distanceM(me, loc) <= FAR_M + slack) { next[id] = was.apart ? { apart: true } : {}; continue; } // 어중간한 거리: 떨어진 것으로 치지 않는다
    const far = was.far || now;
    next[id] = { far, ...((was.apart || now - far >= FAR_MS) && { apart: true }) };
  }
  return { state: next, met, wait };
}
