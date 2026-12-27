import { LayoutGrid, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { QUICK_MESSAGES } from '../config.js';
import { STICKER_ROW, STICKER_SETS, emojiName, isPicture } from '../emoji.js';
import { MAX_STICKERS, packSticker, recentStickers, rememberSticker } from '../services/sticker.js';
import { Emoji } from './Emoji.jsx';
import { Sheet } from './ui.jsx';

export const Combo = ({ combo, className }) => combo?.count > 1 && <span key={combo.count} aria-hidden="true" className={`combo pointer-events-none absolute left-1/2 z-10 flex items-center rounded-full bg-ink px-4 py-1 font-number text-[30px] leading-10 text-white ${className}`}><Emoji e={combo.emoji} className="mr-1.5" />{combo.count}</span>;

/** 이모티콘 고르는 판: 위에서 묶음을 고르고, 누른 만큼 보낸다. 한마디 창과 대화 창에서 함께 쓴다 */
export function StickerBoard({ onTap, combo, className = '', style, wide }) {
  const [tab, setTab] = useState('cat');
  const [group, setGroup] = useState(0); // 0 은 전체
  const set = STICKER_SETS.find((s) => s.id === tab);
  const picture = isPicture(set.list[0]);
  const list = group ? set.groups[group - 1][1] : set.list;
  const open = (id) => { setTab(id); setGroup(0); };
  return (
    <>
      <div role="tablist" aria-label="이모티콘 묶음" className="no-scrollbar -mx-4 mb-2 flex shrink-0 gap-1.5 overflow-x-auto px-4">
        {STICKER_SETS.map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={s.id === tab} onClick={() => open(s.id)} className={`flex h-11 shrink-0 items-center gap-1 rounded-full px-3.5 text-sm font-bold ${s.id === tab ? 'bg-deep text-white' : 'bg-paper'}`}>{s.name}</button>
        ))}
      </div>
      {set.groups && (
        <div role="group" aria-label={`${set.name} 나눠 보기`} className="no-scrollbar -mx-4 mb-1 flex shrink-0 overflow-x-auto border-b border-line px-4">
          {['전체', ...set.groups.map(([n]) => n)].map((n, i) => (
            <button key={n} type="button" aria-pressed={i === group} onClick={() => setGroup(i)} className={`h-11 shrink-0 border-b-[3px] px-3 text-sm font-bold ${i === group ? 'border-accent text-ink' : 'border-transparent text-muted'}`}>{n}</button>
          ))}
        </div>
      )}
      <div className={`relative ${className}`} style={style}>
        <Combo combo={combo} className="top-1/3" />
        <div key={`${tab}${group}`} role="tabpanel" aria-label={set.name} className={`only-y grid h-full content-start overflow-y-auto overscroll-contain ${picture ? `${wide ? 'grid-cols-5' : 'grid-cols-4'} gap-0.5` : 'grid-cols-5'}`}>
          {list.map((e) => <button key={e} type="button" onClick={() => onTap(e)} aria-label={`${emojiName(e)} 보내기`} className={`grid place-items-center transition-transform active:scale-90 ${picture ? `pic-cell aspect-square min-w-0 overflow-hidden leading-none ${wide ? 'text-[min(13.5vw,58px)]' : 'text-[min(16.5vw,68px)]'}` : 'h-[68px] text-[40px]'}`}><Emoji e={e} lazy /></button>)}
        </div>
      </div>
    </>
  );
}

const StickerSheet = ({ onTap, combo, onClose }) => <Sheet title="이모티콘" onClose={onClose}><StickerBoard onTap={onTap} combo={combo} className="h-[min(46dvh,420px)]" /></Sheet>;

/** 스티커는 연달아 누른 만큼 모았다가, 손을 멈추면 한 번에 보낸다 */
export function useStickers(onSend) {
  const [combo, setCombo] = useState(null);
  const held = useRef(null);
  const timer = useRef(0);
  const sendNow = useRef(onSend);
  sendNow.current = onSend;
  const flush = () => {
    clearTimeout(timer.current);
    const c = held.current;
    held.current = null;
    if (!c) return;
    rememberSticker(c.emoji);
    sendNow.current(packSticker(c.emoji, c.count));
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
  return [combo, tap];
}

/** 원터치 문구 + 스티커. 상세 창과 한마디 창에서 함께 쓴다 */
export function QuickButtons({ onSend, compact }) {
  const [text, setText] = useState('');
  const [combo, tap] = useStickers(onSend);
  const [all, setAll] = useState(false);
  const [row, setRow] = useState(() => [...new Set([...recentStickers(), ...STICKER_ROW])]);
  const send = (e) => { e.preventDefault(); const t = text.trim(); if (t) { setText(''); onSend(t); } };
  return (
    <>
      <div className="relative">
        {!all && <Combo combo={combo} className="-top-14" />}
        <div className="-mr-4 flex items-center">
          <button type="button" onClick={() => setAll(true)} aria-label="이모티콘 모두 보기" className="mr-1 flex h-16 w-12 shrink-0 flex-col items-center justify-center gap-1 rounded-card bg-tint text-[11px] leading-3 font-bold"><LayoutGrid size={20} />모두</button>
          <div className="no-scrollbar flex min-w-0 flex-1 items-center overflow-x-auto pr-3">
            {row.map((e) => (
              <button key={e} type="button" onClick={() => tap(e)} aria-label={`${emojiName(e)} 보내기`} className={`grid h-[72px] shrink-0 place-items-center transition-transform active:scale-90 ${isPicture(e) ? 'w-[72px] text-[52px] leading-none' : 'w-[52px] text-[34px]'}`}><Emoji e={e} /></button>
            ))}
          </div>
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
      {all && <StickerSheet onTap={tap} combo={combo} onClose={() => { setAll(false); setRow([...new Set([...recentStickers(), ...STICKER_ROW])]); }} />}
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
  const pic = Boolean(isPicture(emoji));
  const n = pic ? Math.min(20, 3 + count) : Math.min(44, 12 + count * 2);
  return (
    <div aria-hidden="true" className="burst pointer-events-none fixed inset-0 z-[2900] overflow-hidden motion-reduce:hidden">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} style={{ left: `${(i * 37 + 9) % 92}%`, fontSize: (pic ? 58 : 30) + ((i * 13) % 34), '--r': `${((i * 23) % 50) - 25}deg`, '--t': `${1.7 + ((i * 7) % 9) / 10}s`, '--d': `${(i % 7) * 0.07 + Math.floor(i / 14) * 0.25}s` }}><Emoji e={emoji} /></span>
      ))}
      {pic && <div className="burst-hero"><Emoji e={emoji} /></div>}
      {count > 1 && <b className={`burst-count font-number ${pic ? 'under' : ''}`}>×{count}</b>}
    </div>
  );
}
