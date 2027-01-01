import { Lock, Pencil } from 'lucide-react';
import { useState } from 'react';
import { cellStyle } from '../services/monsters.js';
import { answerOf, LONG, questionOf, raidState, readRaid, ROUNDS, weekEnd, wishOf, wishTime } from '../services/play.js';
import { addDays, dayKey } from '../services/time.js';
import RaidFight from './RaidFight.jsx';
import { Avatar, Button, Sheet } from './ui.jsx';
import { YangRank } from './Yang.jsx';
import { CupCard } from './Cup.jsx';

const left = (ms) => { const h = Math.ceil(ms / 3600_000); return h <= 1 ? `${Math.max(1, Math.ceil(ms / 60_000))}분` : h < 24 ? `${h}시간` : `${Math.floor(h / 24)}일${h % 24 ? ` ${h % 24}시간` : ''}`; };

/** 한 줄 적는 칸 */
function Line({ value, label, onSave }) {
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(!value);
  if (!open) return (
    <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-2 rounded-card bg-white/95 px-4 py-3 text-left text-[16px] font-bold text-ink"><span className="min-w-0 flex-1 break-words">{value}</span><Pencil size={17} className="shrink-0 text-muted" aria-label="고치기" /></button>
  );
  const save = (e) => { e.preventDefault(); if (!text.trim()) return; onSave(text); setOpen(false); };
  return (
    <form onSubmit={save} className="flex gap-2">
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={LONG} aria-label={label} placeholder={label} enterKeyHint="done" autoComplete="off" className="h-[52px] min-w-0 flex-1 rounded-card bg-white px-4 text-[16px] text-ink" />
      <button type="submit" disabled={!text.trim()} className="h-[52px] shrink-0 rounded-card bg-ink px-5 font-bold text-white">적기</button>
    </form>
  );
}
const Said = ({ m, children }) => <li className="flex items-center gap-3 py-1.5"><Avatar member={m} size={38} /><span className="min-w-0 flex-1"><span className="block text-[13px] leading-4 font-semibold opacity-80">{m.nickname}</span><span className="block text-[16px] leading-[22px] font-bold break-words">{children}</span></span></li>;
const Faces = ({ list, yes }) => <ul className="mt-3 grid grid-cols-6 gap-y-3">{list.map((m) => <li key={m.id} className="flex min-w-0 flex-col items-center"><span className={yes(m) ? '' : 'opacity-40 grayscale'}><Avatar member={m} size={42} /></span><span className="mt-1 w-full truncate text-center text-[12px] leading-4 font-semibold">{m.nickname}</span><span className="text-[12px] leading-4 font-bold">{yes(m) ? '적었어요' : '아직'}</span></li>)}</ul>;

function Wish({ members, me, now, time, onWish }) {
  const mine = wishOf(me, time.year);
  const list = members.filter((m) => wishOf(m, time.year));
  return (
    <section className="play-wish rounded-sheet p-4 text-white">
      <h3 className="text-[22px] leading-7 font-extrabold">{time.year}년 새해 소원</h3>
      <p className="mt-1 mb-3 flex items-center gap-1.5 text-[15px] leading-[21px] font-semibold">{time.open ? '모두의 소원이 열렸어요' : <><Lock size={16} className="shrink-0" />{left(time.at - now)} 뒤, 1월 1일 0시에 함께 열려요</>}</p>
      <Line key={mine} value={mine} label="나의 새해 소원" onSave={onWish} />
      {time.open ? <ul className="mt-3">{list.filter((m) => m.id !== me?.id).map((m) => <Said key={m.id} m={m}>{wishOf(m, time.year)}</Said>)}</ul> : <Faces list={members} yes={(m) => wishOf(m, time.year)} />}
    </section>
  );
}

function Raid({ members, me, now, onFight }) {
  const s = raidState(members, now);
  const mine = readRaid(me?.raid, now);
  const rest = Math.max(0, ROUNDS - mine.n);
  const full = mine.d >= s.cap;
  return (
    <section className="play-raid mt-3 rounded-sheet p-4 text-white">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-[22px] leading-7 font-extrabold">온 가족 대장</h3>
          <p className="mt-1 text-[15px] leading-[21px] font-semibold">{s.done ? `${s.boss.name}, 다 함께 잡았어요! 배지는 도감에 있어요` : `혼자서는 못 잡아요. 각자 있는 곳에서 힘을 모으세요`}</p>
        </div>
        <span className={s.done ? 'opacity-60 grayscale' : ''} style={cellStyle(s.boss.id, 104)} aria-hidden="true" />
      </div>
      <div className="mt-2 flex items-baseline justify-between text-[14px] font-bold"><span>{s.boss.name}의 남은 힘</span><span className="font-number text-[20px] font-normal">{s.left.toLocaleString('ko-KR')} / {s.hp.toLocaleString('ko-KR')}</span></div>
      <div className="mt-1 h-5 overflow-hidden rounded-full bg-black/30"><div className="h-full rounded-full bg-[#ffd65c] transition-[width] duration-700" style={{ width: `${(s.left / s.hp) * 100}%` }} /></div>
      <ul className="mt-3 grid grid-cols-6 gap-y-3">{s.hits.map(({ m, d }) => <li key={m.id} className="flex min-w-0 flex-col items-center"><Avatar member={m} size={42} /><span className="mt-1 w-full truncate text-center text-[12px] leading-4 font-semibold">{m.nickname}</span><span className="font-number text-[17px] leading-5">{d}</span></li>)}</ul>
      {!s.done && (members.length < 2 ? <p className="mt-3 text-[15px] font-bold">가족을 초대하면 시작할 수 있어요</p> : (
        <>
          <Button disabled={!rest || full} onClick={() => onFight(s.boss)} className="mt-3 h-14 w-full !bg-[#ffd65c] text-[18px] !text-ink">{full ? '내 몫을 다 했어요. 이제 가족 차례' : rest ? `공격하기 (오늘 ${rest}번 남음)` : '오늘은 다 했어요. 내일 또 만나요'}</Button>
          <p className="mt-2 text-[13px] leading-[19px]">걸으면서 몬스터를 잡아도 힘이 더해져요. 보통 10, 희귀 30, 대장 50. {left(weekEnd(now) - now)} 뒤에 새 대장이 옵니다</p>
        </>
      ))}
    </section>
  );
}

function Ask({ members, me, now, onAsk }) {
  const day = dayKey(now);
  const mine = answerOf(me, day);
  const others = members.filter((m) => m.id !== me?.id);
  const said = others.filter((m) => answerOf(m, day));
  const was = dayKey(addDays(now, -1));
  const before = members.filter((m) => answerOf(m, was));
  const [past, setPast] = useState(false);
  return (
    <section className="play-ask mt-3 rounded-sheet p-4 text-ink">
      <h3 className="text-[15px] font-bold">오늘의 질문</h3>
      <p className="mt-0.5 mb-3 text-[22px] leading-[29px] font-extrabold text-balance">{questionOf(now)}</p>
      <Line key={mine} value={mine} label="내 답" onSave={onAsk} />
      {mine ? said.length ? <ul className="mt-2">{said.map((m) => <Said key={m.id} m={m}>{answerOf(m, day)}</Said>)}</ul> : <p className="mt-3 text-[15px] font-semibold">아직 답한 가족이 없어요. 답이 오면 여기에 보입니다</p>
        : <p className="mt-3 flex items-center gap-1.5 text-[15px] font-semibold"><Lock size={16} className="shrink-0" />{said.length ? `${said.map((m) => m.nickname).join(', ')}의 답이 있어요. 내가 답하면 열려요` : '내가 첫 번째로 답해 보세요'}</p>}
      {before.length > 0 && <button type="button" aria-expanded={past} onClick={() => setPast(!past)} className="mt-2 min-h-11 text-[15px] font-bold underline underline-offset-4">어제 답 {past ? '접기' : '보기'}</button>}
      {past && <div><p className="font-bold">{questionOf(addDays(now, -1))}</p><ul>{before.map((m) => <Said key={m.id} m={m}>{answerOf(m, was)}</Said>)}</ul></div>}
    </section>
  );
}

/** 다 같이: 멀리 있어도 가족이 함께 하는 것들 */
export default function PlaySheet({ cup, onGive, members, uid, mon, now, onWish, onAsk, onHit, onClose }) {
  const [foe, setFoe] = useState(null);
  const me = members.find((m) => m.id === uid);
  const time = wishTime(now);
  return (
    <>
      <Sheet title="다 같이" onClose={onClose} tall>
        {cup && <CupCard cup={cup} uid={uid} onGive={onGive} />}
        <YangRank {...{ members, uid, mon, now }} />
        {time && <Wish {...{ members, me, now, time, onWish }} />}
        <Raid {...{ members, me, now }} onFight={setFoe} />
        <Ask {...{ members, me, now, onAsk }} />
      </Sheet>
      {foe && <RaidFight boss={foe} onDone={(n) => { setFoe(null); onHit(n); }} />}
    </>
  );
}
