import { Footprints, Star } from 'lucide-react';
import { badgeOf } from '../services/badges.js';
import { cellStyle } from '../services/monsters.js';

/** 배지 한 개. fill(0~1)만큼 아래에서부터 색이 찬다. 다 차지 않은 곳은 그림자로 보인다 */
function Frame({ size, tone, shape, fill, star, inside, label }) {
  const pic = (on) => (
    <span className={`medal-in ${on ? '' : 'empty'}`} style={on ? { clipPath: `inset(${(1 - fill) * 100}% 0 0 0)` } : undefined}>
      <span className={`medal-edge shape-${shape}`}><span className={`medal-face shape-${shape}`} />{inside(on)}</span>
    </span>
  );
  return (
    <span role="img" aria-label={label} className="medal-box" style={{ width: size, height: size, '--a': tone[0], '--b': tone[1] }}>
      {fill < 1 && pic(false)}
      {fill > 0 && pic(true)}
      {star && fill >= 1 && <span className="medal-star" style={{ width: size * 0.32, height: size * 0.32 }} aria-hidden="true"><Star size={size * 0.2} fill="currentColor" strokeWidth={0} /></span>}
    </span>
  );
}

export default function Medal({ n, fill = 1, star, size = 72 }) {
  const b = badgeOf(n);
  return <Frame size={size} tone={b.tone} shape={b.shape} fill={fill} star={star} label={`${b.name}${fill < 1 ? `, ${Math.round(fill * 100)}% 채움` : star ? ', 희귀 별' : ''}`} inside={(on) => <span className="relative" style={cellStyle(b.id, Math.round(size * 0.7), !on)} />} />;
}
export function WalkMedal({ goal, text, fill, size = 58 }) {
  return <Frame size={size} tone={['#a5d16f', '#3f8f2e']} shape={0} fill={fill} label={`${text} 걸음 배지, ${Math.floor(fill * 100)}% 채움`} inside={() => <span key={goal} className="relative flex flex-col items-center leading-none"><Footprints size={size * 0.3} strokeWidth={2.4} /><b style={{ fontSize: size * 0.23 }} className="mt-0.5 font-number font-normal">{text}</b></span>} />;
}
/** 온 가족 대장 배지 */
export function BossMedal({ boss, size = 72 }) {
  return <Frame size={size} tone={['#ffdf7a', '#c98a00']} shape={4} fill={1} label={`${boss.name} 배지`} inside={() => <span className="relative" style={cellStyle(boss.id, Math.round(size * 0.68))} />} />;
}
