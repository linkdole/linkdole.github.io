import { MapPin, Star } from 'lucide-react';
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

/** 도감의 초희귀: 그 고장에 가야만 잡히는 것들. 고장 하나를 고르면 그곳의 몬스터가 아래에 나온다 */
export default function LocalDex({ all, me }) {
  const [id, setId] = useState(null);
  const now = me && regionAt(me)?.id;
  const [pick, setPick] = useState(null);
  const r = REGIONS.find((x) => x.id === (pick || now || REGIONS[0].id));
  const have = (x) => x.mons.filter((m) => all[m.id]).length;
  return (
    <section>
      <h3 className="mb-1 flex items-center gap-2 font-bold"><span className="epic-tag flex items-center gap-1 rounded-full px-3 py-1 text-[15px] font-extrabold text-white"><Star size={15} fill="currentColor" strokeWidth={0} />초희귀</span>지역 몬스터<span className="ml-auto text-[15px]">{LOCALS.filter((m) => all[m.id]).length} / {LOCALS.length}</span></h3>
      <p className="mb-2.5 text-[14px] leading-5 text-muted">그 고장에 가야만 잡혀요. 잡으면 그 고장 말로 한마디 합니다.</p>
      <div className="grid grid-cols-4 gap-1.5">
        {REGIONS.map((x) => <button key={x.id} type="button" aria-pressed={x.id === r.id} onClick={() => setPick(x.id)} className={`relative flex min-h-[52px] flex-col items-center justify-center rounded-card px-1 ${x.id === r.id ? 'bg-deep text-white' : 'bg-paper'}`}><span className="text-[15px] leading-[18px] font-extrabold break-keep">{x.name === '울릉도·독도' ? '울릉·독도' : x.name}</span><span className="text-[12px] leading-4 font-semibold">{have(x)} / {x.mons.length}</span>{x.id === now && <MapPin size={17} className="absolute top-1 right-1 text-accent" fill="#fff" aria-label="지금 여기" />}</button>)}
      </div>
      <div className="mt-2.5 rounded-sheet bg-paper p-2.5">
        <h4 className="mb-2 flex items-center gap-1.5 text-[18px] font-extrabold"><MapPin size={18} className="text-accent" />{r.name}{now === r.id && <span className="rounded-full bg-deep px-2.5 py-0.5 text-[13px] font-bold text-white">지금 여기</span>}<span className="ml-auto text-[15px]">{have(r)} / {r.mons.length}</span></h4>
        <ul className="grid grid-cols-6 gap-1">
          {r.mons.map((m) => <li key={m.id}><button type="button" onClick={() => setId(m.id)} aria-label={`${m.name}, ${all[m.id] ? `${all[m.id]}마리` : '아직 못 잡음'}`} className={`flex h-full w-full flex-col items-center rounded-[14px] pt-1 pb-1 ${all[m.id] ? 'local-open' : 'bg-card'}`}><span style={cellStyle(m.id, 46, !all[m.id])} aria-hidden="true" /><span className="px-px text-center text-[11.5px] leading-[14px] font-bold break-keep">{m.name}</span></button></li>)}
        </ul>
      </div>
      {id != null && <Told id={id} n={all[id]} here={now === monster(id).local} onClose={() => setId(null)} />}
    </section>
  );
}
