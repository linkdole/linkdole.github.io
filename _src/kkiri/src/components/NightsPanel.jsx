import { X } from 'lucide-react';
import { useAddress } from '../hooks/useAddress.js';
import { PlaceIcon } from './Emoji.jsx';
import { Avatar, IconButton } from './ui.jsx';

const md = (day) => `${Number(day.slice(4, 6))}.${Number(day.slice(6))}`;

function Row({ g, members, lookUp, onPick }) {
  const address = useAddress(g, lookUp && !g.place);
  return (
    <li>
      <button type="button" onClick={onPick} className="flex min-h-[60px] w-full items-center gap-2.5 text-left">
        {g.place ? <PlaceIcon kind={g.place.kind} size={46} /> : <img src="./places/night.webp" alt="" className="size-[46px] shrink-0 object-contain" />}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">{g.name}</span>
          <span className="block truncate text-[13px] text-white/80">{address ? `${address} 근처, ` : ''}마지막 {md(g.last)}</span>
        </span>
        <span className="flex shrink-0 -space-x-2.5">{members.filter((m) => g.who.includes(m.id)).slice(0, 4).map((m) => <Avatar key={m.id} member={m} size={28} />)}</span>
        <span className="w-14 shrink-0 text-right font-number text-2xl leading-none">{g.count}<span className="ml-0.5 font-sans text-xs font-semibold">밤</span></span>
      </button>
    </li>
  );
}

/** 지도에 칠한 동네 ↔ 하룻밤 잔 곳 */
export function ScratchTabs({ nights, onChange }) {
  return (
    <div role="group" aria-label="지도에 볼 것" className="grid flex-1 grid-cols-2 rounded-full bg-white/12 p-1">
      {[[false, '다녀온 동네'], [true, '잔 곳']].map(([v, label]) => (
        <button key={label} type="button" aria-pressed={nights === v} onClick={() => onChange(v)} className={`h-9 rounded-full text-sm font-bold ${nights === v ? 'bg-card text-ink' : ''}`}>{label}</button>
      ))}
    </div>
  );
}

export default function NightsPanel({ members, groups, loaded, who, setWho, lookUp, onPick, onTab, onClose }) {
  const total = groups.reduce((n, g) => n + g.count, 0);
  const away = groups.filter((g) => g.place?.kind !== 'home').reduce((n, g) => n + g.count, 0);
  const one = members.find((m) => m.id === who);
  return (
    <section aria-label="하룻밤 잔 곳" className="sheet-in pointer-events-auto mx-2 rounded-[28px] bg-deep px-4 pt-3 pb-2 text-white shadow-xl shadow-deep/30">
      <div className="flex items-center gap-2"><ScratchTabs nights onChange={onTab} /><IconButton label="잔 곳 닫기" onClick={onClose} className="!bg-white/15 !text-white"><X size={20} /></IconButton></div>
      <div role="group" aria-label="가족 선택" className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4">
        <button type="button" aria-pressed={!one} onClick={() => setWho(null)} className={`h-10 shrink-0 rounded-full px-4 text-sm font-bold ${one ? 'bg-white/12' : 'bg-accent text-ink'}`}>모두</button>
        {members.map((m) => (
          <button key={m.id} type="button" aria-pressed={who === m.id} onClick={() => setWho(m.id)} className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full pr-3.5 pl-1 text-sm font-bold ${who === m.id ? 'bg-accent text-ink' : 'bg-white/12'}`}><Avatar member={m} size={32} />{m.nickname}</button>
        ))}
      </div>
      {total > 0 ? (
        <>
          <p className="mt-2 text-[13px] font-semibold text-[#F9DFC4]"><span className="mr-1 font-number text-[34px] leading-[38px] text-white">{groups.length}</span>곳에서 {total}밤{away > 0 ? `, 집이 아닌 곳에서 ${away}밤` : ''}</p>
          <ul className="no-scrollbar max-h-[min(190px,24dvh)] divide-y divide-white/12 overflow-y-auto">{groups.map((g) => <Row key={g.id} g={g} members={members} lookUp={lookUp} onPick={() => onPick(g)} />)}</ul>
        </>
      ) : <p className="py-5 text-center text-sm">{loaded ? '아직 기록된 밤이 없습니다. 자고 일어나 앱을 열면 하나씩 쌓입니다.' : '불러오는 중'}</p>}
    </section>
  );
}
