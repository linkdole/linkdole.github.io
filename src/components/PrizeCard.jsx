import { Star } from 'lucide-react';
import { useEffect } from 'react';
import { badgeOf } from '../services/badges.js';
import Medal, { BossMedal } from './Medal.jsx';

const BITS = Array.from({ length: 18 }, (_, i) => ({ '--a': `${i * 20 + (i % 3) * 5}deg`, '--d': `${112 + (i % 4) * 22}px`, '--s': `${10 + (i % 3) * 6}px`, '--t': `${(i % 5) * 0.09}s` }));

/** 배지를 받은 순간. { n, star } 는 몬스터 배지, { boss, who } 는 온 가족 대장 */
export default function PrizeCard({ prize, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 5000);
    return () => clearTimeout(t);
  }, [prize]); // eslint-disable-line react-hooks/exhaustive-deps
  const name = prize.boss ? `${prize.boss.name} 배지` : badgeOf(prize.n).name;
  return (
    <button type="button" onClick={onClose} aria-label={`${name}를 받았습니다. 닫기`} className="rare-back fixed inset-0 z-[3000] grid w-full place-items-center">
      <span className="rare-card relative flex flex-col items-center px-6 text-center" role="status">
        <span className="rare-rays" aria-hidden="true" />
        {BITS.map((b, i) => <Star key={i} className="rare-bit" style={b} fill="currentColor" strokeWidth={0} aria-hidden="true" />)}
        <span className="rare-mon">{prize.boss ? <BossMedal boss={prize.boss} size={184} /> : <Medal n={prize.n} star={prize.star} size={184} />}</span>
        <span className="relative mt-4 text-[32px] leading-10 font-extrabold text-white">{name}</span>
        <span className="relative mt-1 text-[16px] leading-6 font-semibold text-white">{prize.boss ? '온 가족이 힘을 모아 잡았어요' : prize.star ? '희귀 별까지 붙은 배지예요!' : '열 마리를 채웠어요. 다음 배지로 가요'}</span>
      </span>
    </button>
  );
}
