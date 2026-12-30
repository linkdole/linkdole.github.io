import { useEffect, useRef, useState } from 'react';
import SignArt from './SignArt.jsx';
import { cellStyle } from '../services/monsters.js';

export const QUIZ_MS = 12_000;

/** 힘이 빠진 대장이 내는 문제. 모두 맞히면 잡히고, 하나라도 틀리거나 시간이 지나면 도망간다 */
export default function BossQuiz({ boss, list, onWin, onLose }) {
  const [at, setAt] = useState(0);
  const [pick, setPick] = useState(null); // 고른 답. 시간이 지났으면 ''
  const first = useRef(null);
  const it = list[at];
  const right = pick === it.answer;
  useEffect(() => { first.current?.focus({ preventScroll: true }); }, [at]);
  useEffect(() => {
    if (pick !== null) {
      const t = setTimeout(() => {
        if (!right) onLose();
        else if (at + 1 < list.length) { setAt(at + 1); setPick(null); } else onWin();
      }, right ? 800 : 2400);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setPick(''), QUIZ_MS);
    return () => clearTimeout(t);
  }, [at, pick]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div role="dialog" aria-modal="true" aria-label={`${boss.name}의 문제`} className="quiz-back fixed inset-0 z-[3000] flex flex-col items-center justify-center px-5">
      <span className={`quiz-mon ${pick !== null ? right ? 'hurt' : 'laugh' : ''}`} style={cellStyle(boss.id, it.art ? 132 : 176)} aria-hidden="true" />
      <div className="quiz-card -mt-4 w-full max-w-sm rounded-sheet bg-card p-5 text-center">
        <p className="text-[14px] font-bold text-muted">{boss.name}의 문제 {at + 1} / {list.length}</p>
        {it.art && <div className="mt-2 flex justify-center"><SignArt id={it.art} /></div>}
        <h2 className="mt-1.5 flex items-center justify-center text-[23px] leading-8 font-extrabold text-balance" style={{ minHeight: it.art ? 40 : 64 }}>{it.q}</h2>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-paper"><div key={at} className="quiz-time h-full rounded-full bg-accent" style={{ animationDuration: `${QUIZ_MS}ms`, animationPlayState: pick === null ? 'running' : 'paused' }} /></div>
        <div className="mt-4 grid gap-2">
          {it.options.map((o, i) => {
            const show = pick !== null && (o === it.answer ? 'bg-leaf text-white' : o === pick ? 'bg-danger text-white' : 'bg-paper opacity-50');
            return <button key={o} ref={i ? null : first} type="button" disabled={pick !== null} onClick={() => setPick(o)} className={`min-h-[54px] rounded-card px-4 text-[18px] font-bold outline-none ${show && !show.includes('opacity') ? '!opacity-100' : ''} ${show || 'bg-paper active:bg-tint'}`}>{o}</button>;
          })}
        </div>
        <p role="status" className="mt-3 min-h-6 text-[16px] font-bold">{pick === null ? '' : right ? '맞았어요!' : pick ? `아쉬워요. 답은 ${it.answer}` : `시간이 지났어요. 답은 ${it.answer}`}</p>
      </div>
    </div>
  );
}
