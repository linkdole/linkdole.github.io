import { Send } from 'lucide-react';
import { useState } from 'react';
import { QUICK_MESSAGES, REACTIONS } from '../config.js';
import { Emoji } from './Emoji.jsx';
import { Sheet } from './ui.jsx';

/** 원터치 문구 + 스티커. 상세 창과 한마디 창에서 함께 쓴다 */
export function QuickButtons({ onSend, compact }) {
  const [text, setText] = useState('');
  const send = (e) => { e.preventDefault(); const t = text.trim(); if (t) { setText(''); onSend(t); } };
  return (
    <>
      <div className="no-scrollbar -mx-4 flex justify-between overflow-x-auto px-3">
        {REACTIONS.map((e) => (
          <button key={e} type="button" onClick={() => onSend(e)} aria-label={`${e} 보내기`} className="grid h-12 w-11 shrink-0 place-items-center text-[30px] leading-none transition-transform active:scale-125"><Emoji e={e} /></button>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-4 gap-1.5">
        {QUICK_MESSAGES.map((t) => (
          <button key={t} type="button" onClick={() => onSend(t)} className="min-h-12 rounded-card bg-tint px-1 text-sm font-bold">{t}</button>
        ))}
      </div>
      <form onSubmit={send} className={`mt-1.5 flex gap-1.5 ${compact ? '[@media(max-height:700px)]:hidden' : ''}`}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={40} aria-label="직접 쓰기" placeholder="직접 쓰기 (40자)" autoComplete="off" enterKeyHint="send" className="h-12 min-w-0 flex-1 rounded-card bg-paper px-4 text-base" />
        <button type="submit" disabled={!text.trim()} aria-label="보내기" title="보내기" className="grid size-12 shrink-0 place-items-center rounded-card bg-brand text-white"><Send size={20} /></button>
      </form>
    </>
  );
}

export default function QuickSheet({ to, onSend, onClose }) {
  return (
    <Sheet title={to ? `${to.nickname}에게 한마디` : '모두에게 한마디'} onClose={onClose}>
      <p className="-mt-2 mb-2 text-sm text-muted">{to ? '이력은 그룹 모두가 봅니다' : '그룹 모두에게 알림이 갑니다'}</p>
      <QuickButtons onSend={onSend} />
    </Sheet>
  );
}

/** 스티커를 주고받을 때 화면에 잠깐 떠오르는 효과 */
export function Burst({ emoji }) {
  return (
    <div aria-hidden="true" className="burst pointer-events-none fixed inset-0 z-[2900] overflow-hidden motion-reduce:hidden">
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} style={{ left: `${(i * 37 + 9) % 92}%`, fontSize: 30 + ((i * 13) % 34), '--r': `${((i * 23) % 50) - 25}deg`, '--t': `${1.7 + ((i * 7) % 9) / 10}s`, '--d': `${(i % 7) * 0.07}s` }}><Emoji e={emoji} /></span>
      ))}
    </div>
  );
}
