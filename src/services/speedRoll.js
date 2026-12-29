import { zoneText } from './roadLimit.js';

/** 속도 숫자를 계기판처럼 한 칸씩 굴려 바꾼다. 빨라질수록 커지고 색이 달라진다. 빨강은 제한 속도를 넘었을 때만 쓴다(showOver) */
export const speedLook = (kmh) => ({ tone: kmh >= 60 ? 'fast' : kmh >= 15 ? 'drive' : 'walk', size: Math.round(24 + Math.min(1, kmh / 90) * 16) });

export function rollSpeed(box, shown, to) {
  const num = box.firstChild;
  const paint = (v) => {
    shown.current = v;
    const { tone, size } = speedLook(v);
    num.textContent = v;
    box.dataset.tone = tone;
    box.style.fontSize = `${size}px`;
  };
  const from = shown.current;
  if (from === to || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { paint(to); return undefined; }
  paint(from);
  const began = performance.now();
  const long = Math.min(900, 250 + Math.abs(to - from) * 45);
  if (Math.abs(to - from) >= 4) box.animate([{ scale: 1 }, { scale: to > from ? 1.16 : 0.9 }, { scale: 1 }], { duration: long, easing: 'ease-out' });
  let raf = requestAnimationFrame(function tick(t) {
    const k = Math.min(1, Math.max(0, (t - began) / long));
    const v = Math.round(from + (to - from) * (1 - (1 - k) ** 2));
    if (v !== shown.current) paint(v);
    if (k < 1) raf = requestAnimationFrame(tick);
  });
  return () => cancelAnimationFrame(raf);
}

/** 제한 속도를 넘으면 빨갛게 바뀌며 한 번 튄다. 넘는 동안은 빨간 채로 둔다. 운전 중에 자꾸 눈이 가지 않게 */
export function showOver(box, state, zone) {
  const over = Boolean(state?.over);
  const was = box.dataset.over;
  const sign = box.lastChild;
  if (zone) {   // 노란 보호구역 표지판. 자리만 알리고 튀지 않는다
    box.dataset.zone = zone.kind;
    const [name, num] = [document.createElement('u'), document.createElement('s')];
    name.textContent = zoneText(zone);
    num.textContent = zone.limit;
    sign.replaceChildren(name, ...(zone.limit ? [num] : []));
  } else {
    delete box.dataset.zone;
    sign.textContent = over ? state.limit : '';
  }
  if (over) box.dataset.over = state.limit;
  else delete box.dataset.over;
  if (!over || was) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  box.animate([{ translate: '0 0', scale: 1 }, { translate: '0 -16px', scale: 1.5, offset: 0.22 }, { translate: '0 0', scale: 0.92, offset: 0.45 }, { translate: '0 -7px', scale: 1.2, offset: 0.65 }, { translate: '0 0', scale: 0.98, offset: 0.84 }, { translate: '0 0', scale: 1 }], { duration: 950, easing: 'ease-out' });
}
