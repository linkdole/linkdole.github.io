import { Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { QUICK_MESSAGES, REACTIONS } from '../config.js';
import { MAX_STICKERS, packSticker } from '../services/sticker.js';
import { Emoji } from './Emoji.jsx';
import { Sheet } from './ui.jsx';

/** 원터치 문구 + 스티커. 상세 창과 한마디 창에서 함께 쓴다 */
export function QuickButtons({ onSend, compact }) {
  const [text, setText] = useState('');
  // 스티커는 연달아 누른 만큼 모았다가, 손을 멈추면 한 번에 보낸다
  const [combo, setCombo] = useState(null);
  const held = useRef(null);
  const timer = useRef(0);
  const sendNow = useRef(onSend);
  sendNow.current = onSend;
  const flush = () => {
    clearTimeout(timer.current);
    const c = held.current;
    held.current = null;
    if (c) sendNow.current(packSticker(c.emoji, c.count));
  };
  const tap = (emoji) => {
    if (held.current && held.current.emoji !== emoji) flush();
    held.current = { emoji, count: Math.min(MAX_STICKERS, (held.current?.count || 0) + 1) };
    setCombo(held.current);
    navigator.vibrate?.(12);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { flush(); setCombo(null); }, 800);
  };
  useEffect(() => flush, []); // eslint-disable-line react-hooks/exhaustive-deps
  const send = (e) => { e.preventDefault(); const t = text.trim(); if (t) { setText(''); onSend(t); } };
  return (
    <>
      <div className="relative">
      {combo?.count > 1 && <span key={combo.count} aria-hidden="true" className="combo pointer-events-none absolute -top-14 left-1/2 z-10 flex items-center rounded-full bg-ink px-4 py-1 font-number text-[30px] leading-10 text-white"><Emoji e={combo.emoji} className="mr-1.5" />{combo.count}</span>}
      <div className="no-scrollbar -mx-4 flex overflow-x-auto px-3">
        {REACTIONS.map((e) => (
          <button key={e} type="button" onClick={() => tap(e)} aria-label={`${e} 보내기`} className="grid h-12 w-11 shrink-0 place-items-center text-[30px] leading-none transition-transform active:scale-125"><Emoji e={e} /></button>
        ))}
      </div>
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
      <p className="-mt-2 mb-2 text-sm text-muted">{to ? '이력은 그룹 모두가 봅니다' : '그룹 모두에게 알림이 갑니다'} 스티커는 연달아 누르면 한꺼번에 갑니다</p>
      <QuickButtons onSend={onSend} />
    </Sheet>
  );
}

/** 스티커를 주고받을 때 화면에 잠깐 떠오르는 효과 */
export function Burst({ emoji, count = 1 }) {
  const n = Math.min(44, 12 + count * 2);
  return (
    <div aria-hidden="true" className="burst pointer-events-none fixed inset-0 z-[2900] overflow-hidden motion-reduce:hidden">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} style={{ left: `${(i * 37 + 9) % 92}%`, fontSize: 30 + ((i * 13) % 34), '--r': `${((i * 23) % 50) - 25}deg`, '--t': `${1.7 + ((i * 7) % 9) / 10}s`, '--d': `${(i % 7) * 0.07 + Math.floor(i / 14) * 0.25}s` }}><Emoji e={emoji} /></span>
      ))}
      {count > 1 && <b className="burst-count font-number">×{count}</b>}
    </div>
  );
}
