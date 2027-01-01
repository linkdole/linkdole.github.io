import { MapPin } from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { cellStyle, monster } from '../services/monsters.js';
import { OPEN, regionAt, SOON } from '../services/regions.js';

/** 누르면 나오는 설명. 못 잡은 것은 흑백이고 어디에 가야 하는지 알려 준다 */
function Told({ id, n, here, onClose }) {
  const m = monster(id);
  return createPortal(
    <button type="button" onClick={onClose} aria-label="닫기" className="fixed inset-0 z-[3000] grid w-full place-items-center bg-deep/60 px-6 text-ink">
      <span role="status" className={`peek-card !min-w-[270px] max-w-[330px] ${n ? 'rare' : ''}`}>
        {n && <span className="mon-say relative mb-4 rounded-sheet bg-white px-5 py-2.5 text-center"><span className="block text-[22px] leading-7 font-extrabold">{m.say}</span><span className="block text-[14px] leading-5 font-semibold text-muted">{m.mean}</span></span>}
        <span style={cellStyle(id, 170, !n)} aria-hidden="true" />
        <span className="mt-1 text-center text-[25px] leading-8 font-extrabold">{m.name}</span>
        <span className="mt-1 text-center text-[16px] leading-[23px] font-semibold text-balance">{n ? `${m.where}에서 ${n}마리 잡았어요` : <><b>{m.where}에서만 잡히는 희귀종</b>이에요. {here ? '지도에서 찾아보세요, 가까이 있을 거예요!' : `${m.where}에 가면 만날 수 있어요`}</>}</span>
      </span>
    </button>, document.body);
}

/** 도감의 '지역 몬스터': 고장마다 열 마리 */
export default function LocalDex({ all, me }) {
  const [id, setId] = useState(null);
  const now = me && regionAt(me);
  return (
    <section className="mt-5">
      <h3 className="mb-1 font-bold">지역 몬스터</h3>
      <p className="mb-2 text-[14px] leading-5 text-muted">그 고장에 가야만 잡혀요. 잡으면 그 고장 말로 한마디 합니다.</p>
      {OPEN.map((r) => {
        const have = r.mons.filter((m) => all[m.id]).length;
        return (
          <div key={r.id} className="mb-2 rounded-sheet bg-paper p-3">
            <h4 className="mb-2 flex items-center gap-1.5 text-[18px] font-extrabold"><MapPin size={18} className="text-accent" />{r.name}{now?.id === r.id && <span className="rounded-full bg-deep px-2.5 py-0.5 text-[13px] font-bold text-white">지금 여기</span>}<span className="ml-auto text-[15px]">{have} / {r.mons.length}</span></h4>
            <ul className="grid grid-cols-5 gap-1.5">
              {r.mons.map((m) => <li key={m.id}><button type="button" onClick={() => setId(m.id)} aria-label={`${m.name}, ${all[m.id] ? `${all[m.id]}마리` : '아직 못 잡음'}`} className={`flex h-full w-full flex-col items-center rounded-card pt-1 pb-1.5 ${all[m.id] ? 'local-open' : 'bg-card'}`}><span style={cellStyle(m.id, 54, !all[m.id])} aria-hidden="true" /><span className="px-0.5 text-center text-[12px] leading-[15px] font-bold break-keep">{m.name}</span></button></li>)}
            </ul>
          </div>
        );
      })}
      {SOON.length > 0 && <p className="rounded-card bg-paper px-4 py-3 text-[14px] leading-5 font-semibold">곧 열릴 곳: {SOON.map((r) => r.name).join(', ')}</p>}
      {id != null && <Told id={id} n={all[id]} here={now?.id === monster(id).local} onClose={() => setId(null)} />}
    </section>
  );
}
