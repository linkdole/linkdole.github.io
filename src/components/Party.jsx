import { Emoji } from './Emoji.jsx';
import { Avatar } from './ui.jsx';

const BITS = ['🎉', '🎂', '🌸', '⭐'];
/** 화면 가득 축하: 기념일과 이벤트 1등 */
export default function Party({ who, pic, word, text, bits = BITS }) {
  return (
    <div role="status" className="meet long pointer-events-none fixed inset-0 z-[2900] grid place-items-center overflow-hidden">
      <div aria-hidden="true" className="meet-rays" />
      {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const far = 135 + (i % 3) * 34; return <span key={i} aria-hidden="true" className="meet-bit" style={{ '--x': `${Math.cos(a) * far}px`, '--y': `${Math.sin(a) * far * 1.15}px`, '--d': `${(i % 5) * 0.05}s`, fontSize: 28 + (i % 3) * 8 }}><Emoji e={bits[i % bits.length]} /></span>; })}
      <div className="meet-card relative flex w-[min(310px,86vw)] flex-col items-center rounded-[34px] px-5 pt-7 pb-6 text-ink">
        {who ? <span className="rounded-full bg-white p-[5px]"><Avatar member={who} size={100} /></span> : pic}
        <p className="meet-word mt-3 font-number text-[44px] leading-[52px]">{word}</p>
        <p className="mt-2 max-w-full truncate rounded-full bg-white px-4 py-1.5 text-[16px] font-bold">{text}</p>
      </div>
    </div>
  );
}
