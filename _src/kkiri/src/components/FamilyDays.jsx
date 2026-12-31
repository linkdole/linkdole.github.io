import { CalendarHeart, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { canLunar, dateText, DAY_KINDS, familyDays, kindOfDay, leftText, SOON, titleOf } from '../services/days.js';
import { dayKey } from '../services/time.js';
import { Emoji } from './Emoji.jsx';
import Party from './Party.jsx';
import { Avatar, Button, Sheet, TextField, Toggle } from './ui.jsx';

const pick = 'h-12 w-full rounded-card bg-paper px-3 text-[16px] font-bold';
const chip = (on) => `min-h-11 rounded-full px-4 text-[15px] font-bold ${on ? 'bg-ink text-white' : 'bg-paper'}`;

function AddDay({ members, onSave, onCancel }) {
  const [v, setV] = useState({ kind: 'birth', name: '', m: 1, d: 1, lunar: false });
  const set = (p) => setV((x) => ({ ...x, ...p }));
  const last = v.lunar ? 30 : new Date(2028, v.m, 0).getDate();
  const ready = v.name.trim() || v.kind === 'wed';
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ready) onSave({ ...v, d: Math.min(v.d, last), name: v.name.trim(), id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` }); }} className="space-y-4">
      <div role="radiogroup" aria-label="무슨 날" className="flex flex-wrap gap-2">{DAY_KINDS.map((k) => <button key={k.id} type="button" role="radio" aria-checked={v.kind === k.id} onClick={() => set({ kind: k.id })} className={chip(v.kind === k.id)}>{k.label}</button>)}</div>
      <div>
        <TextField label={v.kind === 'other' ? '무슨 날인가요' : v.kind === 'wed' ? '누구의 날인가요 (안 적어도 됩니다)' : '누구의 날인가요'} maxLength={14} placeholder={v.kind === 'other' ? '예: 이사한 날' : v.kind === 'wed' ? '예: 엄마 아빠' : '예: 정민'} value={v.name} onChange={(e) => set({ name: e.target.value })} />
        {v.kind === 'birth' && <div className="mt-2 flex flex-wrap gap-2">{members.map((m) => <button key={m.id} type="button" onClick={() => set({ name: m.nickname })} className={`${chip(v.name === m.nickname)} flex items-center gap-1.5 !pl-1.5`}><Avatar member={m} size={32} />{m.nickname}</button>)}</div>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label><span className="mb-1 block text-xs font-semibold text-muted">월</span><select value={v.m} onChange={(e) => set({ m: Number(e.target.value) })} className={pick}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1}월</option>)}</select></label>
        <label><span className="mb-1 block text-xs font-semibold text-muted">일</span><select value={Math.min(v.d, last)} onChange={(e) => set({ d: Number(e.target.value) })} className={pick}>{Array.from({ length: last }, (_, i) => <option key={i} value={i + 1}>{i + 1}일</option>)}</select></label>
      </div>
      {canLunar && <Toggle label="음력" hint="해마다 양력 날짜를 찾아 알려 줍니다" checked={v.lunar} onChange={(lunar) => set({ lunar })} />}
      <div className="grid grid-cols-2 gap-2"><Button type="button" tone="soft" onClick={onCancel}>취소</Button><Button type="submit" disabled={!ready}>저장</Button></div>
    </form>
  );
}

/** 가족 기념일 보기와 적기. 지우기는 적은 사람만 */
export function DaysSheet({ members, uid, now, onAdd, onDrop, onClose }) {
  const list = familyDays(members, now);
  const [adding, setAdding] = useState(!list.length);
  if (adding) return <Sheet title="기념일 적기" onClose={onClose}><AddDay members={members} onCancel={() => (list.length ? setAdding(false) : onClose())} onSave={(d) => { onAdd(d); setAdding(false); }} /></Sheet>;
  return (
    <Sheet title="가족 기념일" onClose={onClose}>
      {list.length ? (
        <ul>{list.map((d) => (
          <li key={`${d.by}${d.id}`} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
            <span className="w-10 shrink-0 text-center text-[32px] leading-none"><Emoji e={kindOfDay(d.kind).emoji} /></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-[16px] font-bold">{titleOf(d)}</span><span className="block text-[13px] text-muted">{dateText(d)}{d.by !== uid && `, ${d.byName}이(가) 적음`}</span></span>
            <span className={`font-number text-[19px] ${d.left <= SOON ? 'text-[#C2560F]' : ''}`}>{leftText(d.left)}</span>
            {d.by === uid && <button type="button" aria-label={`${titleOf(d)} 지우기`} onClick={() => onDrop(d.id)} className="-mr-2 grid size-11 shrink-0 place-items-center text-muted"><Trash2 size={18} /></button>}
          </li>
        ))}</ul>
      ) : <p className="py-4 text-center font-semibold text-muted">저장하고 있습니다</p>}
      <Button className="mt-4 w-full" onClick={() => setAdding(true)}>기념일 적기</Button>
    </Sheet>
  );
}

/** 지도 왼쪽 위: 한 달 안의 가장 가까운 날. 하나도 안 적었을 때만 적는 단추 */
export function DayChip({ members, now, onOpen, className = '' }) {
  const list = familyDays(members, now);
  const d = list[0];
  if (d && d.left > SOON) return null;
  return (
    <button type="button" onClick={onOpen} className={`pointer-events-auto flex h-11 max-w-[230px] items-center gap-1.5 rounded-full pr-4 pl-3 text-[14px] font-bold transition-transform active:scale-95 ${d?.left === 0 ? 'bg-accent text-ink' : 'bg-card text-ink'} ${className}`}>
      {d ? <><span className="shrink-0 text-[21px] leading-none"><Emoji e={kindOfDay(d.kind).emoji} /></span><span className="truncate">{titleOf(d)}</span><span className={`shrink-0 font-number text-[17px] font-normal ${d.left === 0 ? '' : 'text-[#C2560F]'}`}>{leftText(d.left)}</span></>
        : <><CalendarHeart size={19} className="shrink-0 text-accent" /> 가족 기념일 적기</>}
    </button>
  );
}

/** 생일과 결혼기념일에 그날 처음 열면 한 번 축하한다. 기일에는 하지 않는다 */
export function DayParty({ gid, members, now, quiet }) {
  const [show, setShow] = useState(null);
  const due = familyDays(members, now).find((d) => d.left === 0 && kindOfDay(d.kind).party);
  const key = due && `kkiri.party.${gid}.${dayKey(now)}.${due.by}${due.id}`;
  useEffect(() => {
    if (!key || quiet || show) return;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch { return; }
    setShow(due);
  }, [key, quiet]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!show) return undefined;
    const t = setTimeout(() => setShow(null), 5700);
    return () => clearTimeout(t);
  }, [show]);
  if (!show) return null;
  const who = members.find((m) => m.nickname === show.name);
  return <Party who={who} pic={<span className="text-[96px] leading-none"><Emoji e={kindOfDay(show.kind).emoji} /></span>} word="축하해요!" text={titleOf(show)} />;
}
