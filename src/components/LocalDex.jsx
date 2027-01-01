import { ChevronDown, MapPin, Star } from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { cellStyle, monster } from '../services/monsters.js';
import { LOCALS, regionAt, REGIONS } from '../services/regions.js';

/** 누르면 나오는 설명. 못 잡은 것은 흑백이고 어디에 가야 하는지 알려 준다 */
function Told({ id, n, here, onClose }) {
  const m = monster(id);
  return createPortal(
    <button type="button" onClick={onClose} aria-label="닫기" className="fixed inset-0 z-[3000] grid w-full place-items-center bg-deep/60 px-6 text-ink">
      <span role="status" className={`peek-card !min-w-[270px] max-w-[330px] ${n ? 'epic' : ''}`}>
        {n && <span className="mon-say relative mb-4 rounded-sheet bg-white px-5 py-2.5 text-center"><span lang={m.lang} className="block text-[22px] leading-7 font-extrabold">{m.say}</span><span className="block text-[14px] leading-5 font-semibold text-muted">{m.mean}</span></span>}
        <span style={cellStyle(id, 170, !n)} aria-hidden="true" />
        <span className="epic-tag mt-2 flex items-center gap-1 rounded-full px-3 py-1 text-[14px] font-extrabold text-white"><Star size={14} fill="currentColor" strokeWidth={0} />초희귀{m.rare ? ' 으뜸' : ''}</span>
        <span className="mt-1 text-center text-[25px] leading-8 font-extrabold">{m.name}</span>
        <span className="mt-1 text-center text-[16px] leading-[23px] font-semibold text-balance">{n ? `${m.where}에서 ${n}마리 잡았어요` : <><b>{m.where}에서만 잡히는 초희귀종</b>이에요. {here ? '지도에서 찾아보세요, 가까이 있을 거예요!' : `${m.where}에 가면 만날 수 있어요`}</>}</span>
      </span>
    </button>, document.body);
}

function Region({ r, all, here, onPick }) {
  const [open, setOpen] = useState(here);
  const have = r.mons.filter((m) => all[m.id]).length;
  return (
    <div className="mb-2 rounded-sheet bg-paper">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[54px] w-full items-center gap-1.5 px-3.5 text-left text-[18px] font-extrabold">
        <MapPin size={18} className="shrink-0 text-accent" />{r.name}{here && <span className="rounded-full bg-deep px-2.5 py-0.5 text-[13px] font-bold text-white">지금 여기</span>}
        <span className={`ml-auto text-[15px] ${have ? '' : 'text-muted'}`}>{have} / {r.mons.length}</span><ChevronDown size={20} className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul className="grid grid-cols-5 gap-1.5 px-3 pb-3">
          {r.mons.map((m) => <li key={m.id}><button type="button" onClick={() => onPick(m.id)} aria-label={`${m.name}, ${all[m.id] ? `${all[m.id]}마리` : '아직 못 잡음'}`} className={`flex h-full w-full flex-col items-center rounded-card pt-1 pb-1.5 ${all[m.id] ? 'local-open' : 'bg-card'}`}><span style={cellStyle(m.id, 54, !all[m.id])} aria-hidden="true" /><span className="px-0.5 text-center text-[12px] leading-[15px] font-bold break-keep">{m.name}</span></button></li>)}
        </ul>
      )}
    </div>
  );
}

/** 도감의 초희귀: 그 고장에 가야만 잡히는 것들. 지금 있는 곳이 맨 위에 펼쳐져 있다 */
export default function LocalDex({ all, me }) {
  const [id, setId] = useState(null);
  const now = me && regionAt(me)?.id;
  const list = [...REGIONS].sort((a, b) => (b.id === now) - (a.id === now));
  return (
    <section className="mt-5">
      <h3 className="mb-1 flex items-center gap-2 font-bold"><span className="epic-tag flex items-center gap-1 rounded-full px-3 py-1 text-[15px] font-extrabold text-white"><Star size={15} fill="currentColor" strokeWidth={0} />초희귀</span>지역 몬스터<span className="ml-auto text-[15px]">{LOCALS.filter((m) => all[m.id]).length} / {LOCALS.length}</span></h3>
      <p className="mb-2 text-[14px] leading-5 text-muted">그 고장에 가야만 잡혀요. 잡으면 그 고장 말로 한마디 합니다.</p>
      {list.map((r) => <Region key={r.id} r={r} all={all} here={r.id === now} onPick={setId} />)}
      {id != null && <Told id={id} n={all[id]} here={now === monster(id).local} onClose={() => setId(null)} />}
    </section>
  );
}
