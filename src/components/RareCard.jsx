import { Star } from 'lucide-react';
import { useEffect } from 'react';
import { cellStyle } from '../services/monsters.js';

const BITS = Array.from({ length: 18 }, (_, i) => ({ '--a': `${i * 20 + (i % 3) * 5}deg`, '--d': `${112 + (i % 4) * 22}px`, '--s': `${10 + (i % 3) * 6}px`, '--t': `${(i % 5) * 0.09}s` }));

/** 희귀한 몬스터를 잡은 순간. 누르거나 4초(말하는 것은 6초)가 지나면 닫힌다 */
export default function RareCard({ got, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, got.say ? 6000 : 4000);
    return () => clearTimeout(t);
  }, [got]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button type="button" onClick={onClose} aria-label={`${got.name}, 잡았습니다. 닫기`} className="rare-back fixed inset-0 z-[3000] grid w-full place-items-center">
      <span className="rare-card relative flex flex-col items-center" role="status">
        <span className={`rare-rays ${got.where ? 'epic' : ''}`} aria-hidden="true" />
        {BITS.map((b, i) => <Star key={i} className="rare-bit" style={b} fill="currentColor" strokeWidth={0} aria-hidden="true" />)}
        {got.say && <span className="mon-say relative mb-4 max-w-[84vw] rounded-sheet bg-white px-5 py-3 text-center text-ink"><span lang={got.lang} className="block text-[25px] leading-8 font-extrabold">{got.say}</span><span className="block text-[15px] leading-5 font-semibold text-muted">{got.mean}</span></span>}
        <span className="rare-mon" style={cellStyle(got.id, 160)} aria-hidden="true" />
        <span className={`relative mt-3 flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[15px] font-extrabold ${got.where ? 'epic-tag text-white' : 'bg-[#ffd65c] text-ink'}`}><Star size={17} fill="currentColor" strokeWidth={0} />{got.where ? `초희귀${got.hard ? ' 으뜸' : ''} · ${got.where}에서만` : got.solo ? '새해 부대장' : got.boss ? got.event ? '새해 대장' : '대장' : got.event ? '새해 한정' : '희귀'}</span>
        <span className="relative mt-2 text-[32px] leading-10 font-extrabold text-white">{got.name}</span>
        <span className="relative text-[15px] font-semibold text-white">{got.with ? `${got.with}, 함께 잡았어요` : got.event ? '새해 복 많이 받으세요' : got.n > 1 ? `${got.n}마리째 잡았어요` : '도감에 새로 들어왔어요'}</span>
      </span>
    </button>
  );
}
