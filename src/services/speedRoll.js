/** 속도 숫자를 계기판처럼 한 칸씩 굴려 바꾼다. 빨라질수록 커지고 색이 달라진다 */
export const speedLook = (kmh) => ({ tone: kmh >= 100 ? 'hot' : kmh >= 60 ? 'fast' : kmh >= 15 ? 'drive' : 'walk', size: Math.round(24 + Math.min(1, kmh / 90) * 16) });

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
