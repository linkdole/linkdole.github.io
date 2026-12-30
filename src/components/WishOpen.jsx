import { Star } from 'lucide-react';
import { useState } from 'react';
import { wishOf, wishTime } from '../services/play.js';
import { Avatar, Button } from './ui.jsx';

const BITS = Array.from({ length: 26 }, (_, i) => ({ left: `${(i * 37 + 9) % 100}%`, top: `${(i * 53 + 5) % 92}%`, width: 8 + (i % 4) * 5, height: 8 + (i % 4) * 5, animationDelay: `${(i % 7) * 0.2}s` }));

/** 1월 1일 0시, 가족의 소원이 한꺼번에 열린다. 첫 주에 앱을 열면 한 번 보여 준다 */
export default function WishOpen({ gid, members, now }) {
  const time = wishTime(now);
  const key = `kkiri.wish.${gid}.${time?.year}`;
  const [shut, setShut] = useState('');
  const list = time ? members.filter((m) => wishOf(m, time.year)) : [];
  let seen = shut === key;
  try { seen ||= localStorage.getItem(key) === '1'; } catch { /* 이번에만 */ }
  if (!time?.open || seen || !list.length || new Date(now).getDate() > 7) return null;
  const close = () => { try { localStorage.setItem(key, '1'); } catch { /* 이번에만 */ } setShut(key); };
  return (
    <div role="dialog" aria-modal="true" aria-label="새해 소원" className="wish-open fixed inset-0 z-[2900] flex flex-col items-center overflow-y-auto px-5 pt-[calc(48px+env(safe-area-inset-top))] pb-[calc(24px+env(safe-area-inset-bottom))] text-white">
      {BITS.map((b, i) => <Star key={i} className="wish-bit" style={b} fill="currentColor" strokeWidth={0} aria-hidden="true" />)}
      <p className="relative font-number text-[68px] leading-[72px] text-[#ffd65c]">{time.year}</p>
      <h2 className="relative mt-1 text-[24px] leading-8 font-extrabold">새해 복 많이 받으세요</h2>
      <p className="relative mb-5 text-[16px] font-semibold">우리 가족의 소원이 열렸어요</p>
      <ul className="relative w-full max-w-sm space-y-2.5">
        {list.map((m, i) => (
          <li key={m.id} className="wish-card flex items-center gap-3 rounded-card bg-card p-3.5 text-ink" style={{ animationDelay: `${0.3 + i * 0.25}s` }}>
            <Avatar member={m} size={48} />
            <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold text-muted">{m.nickname}</span><span className="block text-[18px] leading-6 font-bold break-words">{wishOf(m, time.year)}</span></span>
          </li>
        ))}
      </ul>
      <Button onClick={close} className="relative mt-auto h-14 w-full max-w-sm shrink-0 !bg-[#ffd65c] text-[18px] !text-ink">올해도 함께해요</Button>
    </div>
  );
}
