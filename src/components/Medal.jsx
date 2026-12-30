import { Star } from 'lucide-react';
import { badgeOf, man } from '../services/badges.js';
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
const SHEETS = { walk: [8, 1], king: [6, 5], king2: [6, 7] };
/** 걸음 배지. 채우기 전에는 그림자로 가려 둔다. state: 'done' | 'now' | 'lock' */
export function WalkMedal({ w, state = 'done', rate = 0, size = 62 }) {
  const [cols, rows] = SHEETS[w.sheet];
  const at = { backgroundImage: `url(./rank/${w.sheet}.webp)`, backgroundSize: `${cols * 100}% ${rows * 100}%`, backgroundPosition: `${((w.at % cols) / (cols - 1)) * 100}% ${rows > 1 ? (Math.floor(w.at / cols) / (rows - 1)) * 100 : 0}%` };
  return (
    <span role="img" aria-label={state === 'done' ? `${w.name}, 받음` : `${w.how || `${man(w.goal)} 걸음`} 배지, ${state === 'now' ? `${Math.floor(rate * 100)}% 채움` : '아직'}`} className={`walk-badge ${state}`} style={{ width: size, height: size, '--p': `${rate * 360}deg` }}>
      <i style={at} />
      {state !== 'done' && <b style={{ fontSize: size * 0.4 }}>?</b>}
      {state === 'done' && size < 60 && <em aria-hidden="true">달성</em>}
    </span>
  );
}
/** 온 가족 대장 배지 */
export function BossMedal({ boss, size = 72 }) {
  return <Frame size={size} tone={['#ffdf7a', '#c98a00']} shape={4} fill={1} label={`${boss.name} 배지`} inside={() => <span className="relative" style={cellStyle(boss.id, Math.round(size * 0.68))} />} />;
}
