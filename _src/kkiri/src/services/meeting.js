import { distanceM } from './geo.js';

const FAR_M = 300; // 이보다 멀어야 '떨어져 있음'. 같이 있을 때 GPS 가 어긋나는 거리보다 넉넉히 크다
const APART_MS = 2 * 3_600_000; // 함께 나서면 앞차·뒤차로 갈렸다 붙기를 되풀이한다. 두 시간 넘게 못 만났어야 떨어져 있던 것이다
const CLOSE_MS = 20_000; // 스쳐 지나간 것은 만남이 아니다

/**
 * 떨어져 있던 가족과 정말 만났는지 (순수 함수).
 * 마지막으로 함께 있은 지 2시간이 넘고 300m(두 폰의 GPS 오차는 더 봐줌) 넘게 떨어져 있다가, 20초 넘게 같이 있을 때만 만남이다.
 * @param state   { [id]: { last: 마지막으로 함께 있던 때, far: 멀어진 것을 처음 본 때, apart: 정말 떨어짐, close: 같이 있기 시작한 때 } }
 * @param others  [{ id, loc }] 위치가 오래되지 않은 사람만
 * @param withMe  지금 나와 같이 있는 사람 id 들
 * @returns { state, met: [id], wait: 20초를 채우는 중 }
 */
export function meeting(state, me, others, withMe, now) {
  const next = { ...state };
  const met = [];
  const soon = []; // 같이 왔는데 20초를 아직 못 채운 사람
  for (const { id, loc } of others) {
    const was = state[id] || {};
    if (withMe.includes(id)) {
      const close = was.close || now;
      // 이미 같은 차로 달리고 있다: 쉬던 폰이 뒤늦게 깨어 차 자리로 건너온 것이지, 지금 만난 것이 아니다
      if (was.apart && now - close < CLOSE_MS && me.status === 'vehicle' && loc.status === 'vehicle') { next[id] = { close, last: now }; continue; }
      if (was.apart && now - close >= CLOSE_MS) met.push(id);
      else if (was.apart) soon.push(id);
      next[id] = { close, last: was.apart ? was.last : now, ...(was.apart && { apart: true }) };
      continue;
    }
    const slack = Math.min(500, (me.accuracy || 0) + (loc.accuracy || 0));
    if (distanceM(me, loc) <= FAR_M + slack) { // 어중간한 거리: 함께 다니던 사이면 아직 함께, 떨어져 있던 사이면 아직 떨어짐
      next[id] = was.apart ? { last: was.last, apart: true } : was.last ? { last: now } : {};
      continue;
    }
    const far = was.far || now;
    next[id] = { last: was.last, far, ...((was.apart || now - (was.last || far) >= APART_MS) && { apart: true }) };
  }
  if (met.length) for (const id of [...met, ...soon]) next[id] = { close: next[id].close, last: now }; // 여럿이 함께 오면 한 번만 축하한다
  return { state: next, met, wait: !met.length && soon.length > 0 };
}
