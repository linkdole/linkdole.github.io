import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cellStyle } from '../services/monsters.js';
import { ROUND_MS } from '../services/play.js';

/** 온 가족 대장 공격 한 번: 10초 동안 누른 만큼 힘이 된다 */
export default function RaidFight({ boss, onDone }) {
  const [ready, setReady] = useState(3); // 3, 2, 1, 0(시작), -1(끝)
  const [n, setN] = useState(0);
  const [pops, setPops] = useState([]);
  const count = useRef(0);
  useEffect(() => {
    if (ready < 0) return undefined;
    const t = setTimeout(() => setReady(ready - 1), ready ? 700 : ROUND_MS);
    return () => clearTimeout(t);
  }, [ready]);
  useEffect(() => {
    if (ready !== -1) return undefined;
    const t = setTimeout(() => onDone(count.current), 1500);
    return () => clearTimeout(t);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const hit = (e) => {
    if (ready !== 0) return;
    count.current += 1;
    setN(count.current);
    navigator.vibrate?.(12);
    const box = e.currentTarget.getBoundingClientRect();
    setPops((l) => [...l.slice(-7), { id: count.current, x: e.clientX - box.left, y: e.clientY - box.top }]);
  };
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${boss.name} 공격`} onPointerDown={hit} className="raid-back fixed inset-0 z-[3000] flex touch-none flex-col items-center justify-center text-white select-none">
      <p className="text-[20px] font-extrabold">{ready > 0 ? '화면을 마구 누르세요' : ready === 0 ? boss.name : '수고했어요!'}</p>
      <p className="font-number text-[84px] leading-[92px]" role="status">{ready > 0 ? ready : n}</p>
      <span key={n} className={`${n ? 'raid-hit' : 'quiz-mon'} pointer-events-none`} style={cellStyle(boss.id, 280)} aria-hidden="true" />
      <div className="mt-6 h-3.5 w-64 overflow-hidden rounded-full bg-white/20">{ready === 0 && <div className="quiz-time h-full rounded-full bg-[#ffd65c]" style={{ animationDuration: `${ROUND_MS}ms` }} />}</div>
      <p className="mt-3 h-6 text-[16px] font-semibold">{ready < 0 ? `대장을 ${n}만큼 공격했어요` : ''}</p>
      {pops.map((p) => <b key={p.id} className="raid-pop" style={{ left: p.x, top: p.y }} aria-hidden="true">+1</b>)}
    </div>, document.body);
}
