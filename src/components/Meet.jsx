import { Emoji } from './Emoji.jsx';
import { Avatar } from './ui.jsx';

const BITS = ['🎉', '💕', '🌸', '⭐'];

/** 떨어져 있던 가족과 만났을 때 화면 가득 축하 */
export default function Meet({ people }) {
  const names = people.map((m) => m.nickname).join(', ');
  return (
    <div role="status" className="meet pointer-events-none fixed inset-0 z-[2900] grid place-items-center overflow-hidden">
      <div aria-hidden="true" className="meet-rays" />
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const far = 130 + (i % 3) * 34;
        return <span key={i} aria-hidden="true" className="meet-bit" style={{ '--x': `${Math.cos(a) * far}px`, '--y': `${Math.sin(a) * far * 1.15}px`, '--d': `${(i % 5) * 0.05}s`, fontSize: 28 + (i % 3) * 8 }}><Emoji e={BITS[i % 4]} /></span>;
      })}
      <div className="meet-card relative flex w-[min(310px,86vw)] flex-col items-center rounded-[34px] px-5 pt-7 pb-6 text-ink">
        <div className="flex items-center">
          {people.slice(0, 5).map((m, i) => <span key={m.id} className="meet-face rounded-full bg-white p-[5px] shadow-md shadow-[#c98a3c]/30" style={{ marginLeft: i ? -16 : 0, '--tilt': `${i % 2 ? 7 : -7}deg` }}><Avatar member={m} size={people.length > 3 ? 60 : people.length > 2 ? 78 : 94} /></span>)}
        </div>
        <p className="meet-word mt-3 font-number text-[46px] leading-[52px]">만났다!</p>
        <p className="mt-2 max-w-full truncate rounded-full bg-white px-4 py-1.5 text-[16px] font-bold">{names}</p>
      </div>
    </div>
  );
}
