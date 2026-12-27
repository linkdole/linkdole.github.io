import { ChevronLeft, Keyboard, Send, Smile } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { QUICK_MESSAGES } from '../config.js';
import { useLive } from '../hooks/useLive.js';
import { readSticker } from '../services/sticker.js';
import { talkBetween, talking } from '../services/talk.js';
import { addDays, clock, dayStart } from '../services/time.js';
import { Emoji, EmojiText } from './Emoji.jsx';
import { StickerBoard, useStickers } from './QuickSheet.jsx';
import { Avatar, IconButton, useSeen } from './ui.jsx';

const dayName = (at) => { const d = new Date(at); const n = Math.round((dayStart(Date.now()) - dayStart(at)) / 86400_000); return n === 0 ? '오늘' : n === 1 ? '어제' : `${d.getMonth() + 1}월 ${d.getDate()}일`; };

function Line({ e, mine }) {
  const s = readSticker(e.text);
  return (
    <li className={`flex items-end gap-1.5 ${mine ? 'flex-row-reverse' : ''}`}>
      {s ? <span className="relative text-[62px] leading-none"><Emoji e={s.emoji} />{s.count > 1 && <b className="absolute -right-1 bottom-0 rounded-full bg-ink px-2 font-number text-base leading-6 font-normal text-white">×{s.count}</b>}</span>
        : <span className={`max-w-[72%] rounded-[20px] px-3.5 py-2 text-[17px] leading-6 [overflow-wrap:anywhere] ${mine ? 'rounded-br-md bg-brand text-white' : 'rounded-bl-md bg-card'}`}><EmojiText>{e.text}</EmojiText></span>}
      <time className="shrink-0 text-[11px] font-semibold text-muted">{!e.to && '모두에게 '}{clock(e.at)}</time>
    </li>
  );
}

/** 한 사람과 넓게 주고받는 창. 위에는 지난 이야기, 아래에는 이모티콘 판이나 키보드 */
export default function TalkScreen({ store, groupId, me, you, where, onSend, onClose }) {
  const seen = useSeen();
  const [text, setText] = useState('');
  const [size, setSize] = useState('small'); // 이모티콘 판: off(접음) / small / big. 글을 쓰면 키보드에 자리를 내준다
  const [pull, setPull] = useState(null); // 손잡이를 끄는 동안의 판 높이(px)
  const board = size !== 'off' || pull !== null;
  const [combo, tap] = useStickers(onSend);
  const from = useMemo(() => addDays(dayStart(Date.now()), -6), []);
  const events = useLive((cb) => store.subscribeEvents(groupId, { from, max: 500 }, cb), null, [groupId, from]);
  const list = useMemo(() => talkBetween(events || [], me.id, you.id), [events, me.id, you.id]);
  useEffect(() => { talking.id = you.id; return () => { talking.id = null; }; }, [you.id]);
  const end = useRef(null);
  const input = useRef(null);
  const height = seen?.height;
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [list.length, size, height]);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const send = (e) => { e.preventDefault(); const t = text.trim(); if (t) { setText(''); onSend(t); } };
  const swap = () => { if (board) input.current?.focus(); else { input.current?.blur(); setSize('small'); } };
  const typing = Boolean(height) && height < window.innerHeight - 120; // 키보드가 올라와 있음
  const full = height || window.innerHeight;
  const steps = { off: 0, small: Math.max(132, full * 0.2), big: full * 0.44 };
  const drag = useRef(null);
  const grab = (e) => { e.currentTarget.setPointerCapture(e.pointerId); input.current?.blur(); drag.current = { y: e.clientY, h: steps[size], moved: false }; };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    if (Math.abs(e.clientY - d.y) > 6) d.moved = true;
    if (d.moved) { d.now = Math.min(steps.big, Math.max(0, d.h + d.y - e.clientY)); setPull(d.now); }
  };
  const drop = () => {
    const d = drag.current;
    drag.current = null;
    setPull(null);
    if (!d) return;
    if (!d.moved) { setSize(size === 'big' ? 'small' : size === 'small' ? 'big' : 'small'); return; }
    // 끈 방향으로 한 칸은 꼭 움직이게
    const way = d.now - d.h;
    const near = Object.entries(steps).sort((a, b) => Math.abs(a[1] - d.now) - Math.abs(b[1] - d.now))[0][0];
    setSize(near !== size || Math.abs(way) < 24 ? near : way > 0 ? (size === 'off' ? 'small' : 'big') : size === 'big' ? 'small' : 'off');
  };

  return createPortal(
    <div className="fixed inset-0 z-[2050] bg-paper text-ink">
      <div role="dialog" aria-modal="true" aria-label={`${you.nickname}와 대화`} className="sheet-in absolute inset-x-0 mx-auto flex max-w-lg flex-col" style={seen || { top: 0, height: '100%' }}>
        <header className="flex shrink-0 items-center gap-2 bg-deep px-1.5 pt-[calc(2px+env(safe-area-inset-top))] pb-1.5 text-white">
          <IconButton label="지도로 돌아가기" onClick={onClose} className="!bg-transparent !text-white"><ChevronLeft size={26} /></IconButton>
          <Avatar member={you} size={38} />
          <div className="min-w-0"><h2 className="truncate text-[17px] leading-[22px] font-bold">{you.nickname}</h2><p className="truncate text-[13px] leading-[18px] text-white/80">{where}</p></div>
        </header>
        <ol aria-label="주고받은 말" onPointerDown={() => { if (size === 'big') setSize('small'); }} className="only-y min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-4 py-3">
          {events && !list.length && <li className="grid h-full place-items-center text-center text-[15px] text-muted"><span>최근 일주일 동안 주고받은 말이 없습니다.<br />아래에서 하나 눌러 보세요.<br /><span className="text-[13px]">이력에서는 그룹 모두가 봅니다.</span></span></li>}
          {list.map((e, i) => (
            <div key={e.id} className="contents">
              {(!i || dayStart(list[i - 1].at) !== dayStart(e.at)) && <li className="py-1 text-center text-xs font-bold text-muted">{dayName(e.at)}</li>}
              <Line e={e} mine={e.uid === me.id} />
            </div>
          ))}
          <li ref={end} aria-hidden="true" />
        </ol>
        <div className={`flex shrink-0 flex-col rounded-t-sheet bg-card px-4 shadow-[0_-6px_20px_rgb(11_40_44/0.12)] ${typing ? 'pb-2' : 'pb-[calc(8px+env(safe-area-inset-bottom))]'}`}>
          <button type="button" aria-label={size === 'big' ? '이모티콘 판 줄이기' : '이모티콘 판 키우기'} onPointerDown={grab} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSize(size === 'small' ? 'big' : 'small'); } }} className="-mx-4 grid h-6 shrink-0 touch-none place-items-center"><span className="h-1 w-11 rounded-full bg-line" /></button>
          <form onSubmit={send} className="flex gap-1.5">
            <button type="button" onClick={swap} aria-label={board ? '키보드 열기' : '이모티콘 열기'} title={board ? '키보드' : '이모티콘'} className="grid size-12 shrink-0 place-items-center rounded-card bg-tint">{board ? <Keyboard size={22} /> : <Smile size={22} />}</button>
            <input ref={input} value={text} onFocus={() => setSize('off')} onChange={(e) => setText(e.target.value)} maxLength={40} aria-label="메시지 쓰기" placeholder="메시지" autoComplete="off" enterKeyHint="send" className="h-12 min-w-0 flex-1 rounded-card bg-paper px-4 text-base" />
            <button type="submit" disabled={!text.trim()} onMouseDown={(e) => e.preventDefault()} aria-label="보내기" title="보내기" className="grid size-12 shrink-0 place-items-center rounded-card bg-accent text-ink disabled:opacity-50"><Send size={20} /></button>
          </form>
          {!board && <div className="no-scrollbar -mx-4 mt-2 flex shrink-0 gap-1.5 overflow-x-auto px-4">
            {QUICK_MESSAGES.map((t) => <button key={t} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onSend(t)} className="h-11 shrink-0 rounded-full bg-tint px-4 text-sm font-bold">{t}</button>)}
          </div>}
          {board && <div className="mt-2 flex min-h-0 flex-col"><StickerBoard wide onTap={tap} combo={combo} style={{ height: pull ?? steps[size] }} /></div>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
