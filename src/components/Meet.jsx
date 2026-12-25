import { Emoji } from './Emoji.jsx';
import { Avatar } from './ui.jsx';

const BITS = ['🎉', '⭐', '🍊', '💛'];

/** 떨어져 있던 가족과 만났을 때 화면 가득 축하 */
export default function Meet({ people }) {
  const names = people.map((m) => m.nickname).join(', ');
  return (
    <div role="status" className="meet pointer-events-none fixed inset-0 z-[2900] grid place-items-center overflow-hidden">
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const far = 130 + (i % 3) * 34;
        return <span key={i} aria-hidden="true" className="meet-bit" style={{ '--x': `${Math.cos(a) * far}px`, '--y': `${Math.sin(a) * far * 1.15}px`, '--d': `${(i % 5) * 0.05}s`, fontSize: 28 + (i % 3) * 8 }}><Emoji e={BITS[i % 4]} /></span>;
      })}
      <div className="meet-card flex flex-col items-center rounded-[32px] bg-deep px-7 pt-6 pb-5 text-white shadow-xl shadow-deep/40">
        <div className="flex">
          {people.slice(0, 5).map((m, i) => <span key={m.id} className="meet-face rounded-full bg-deep p-1" style={{ marginLeft: i ? -18 : 0, '--tilt': `${i % 2 ? 7 : -7}deg` }}><Avatar member={m} size={people.length > 3 ? 64 : 84} /></span>)}
        </div>
        <p className="mt-3 font-number text-[34px] leading-10 text-[#F9DFC4]">만났다!</p>
        <p className="mt-0.5 max-w-[240px] truncate text-[15px] font-bold">{names}</p>
      </div>
    </div>
  );
}
