import { X } from 'lucide-react';
import { EXPLORE_KM } from '../config.js';
import { CELL_KM2 } from '../services/hexGrid.js';
import { ScratchTabs } from './NightsPanel.jsx';
import { Avatar, IconButton } from './ui.jsx';

const area = (n) => (n * CELL_KM2).toFixed(1);

/** 다녀온 동네를 켰을 때의 하단 창: 가족 합계와 한 사람씩 */
export default function ScratchPanel({ members, visited, percent, who, setWho, onTab, onClose }) {
  const all = new Set(members.flatMap((m) => visited[m.id] || [])).size;
  const rows = members.map((m) => ({ m, n: visited[m.id]?.length || 0 })).sort((a, b) => b.n - a.n);
  const max = Math.max(1, rows[0]?.n || 0);
  const picked = rows.find((r) => r.m.id === who);
  return (
    <section aria-label="다녀온 동네" className="sheet-in pointer-events-auto mx-2 rounded-[28px] bg-deep px-4 pt-3 pb-3 text-white shadow-xl shadow-deep/30">
      <div className="mb-2 flex items-center gap-2"><ScratchTabs nights={false} onChange={onTab} /><IconButton label="다녀온 동네 닫기" onClick={onClose} className="!bg-white/15 !text-white"><X size={20} /></IconButton></div>
        <div>
          <p className="text-[13px] font-semibold">{picked ? `${picked.m.nickname} 혼자 칠한 동네` : '우리 가족이 칠한 동네'}</p>
          <p className="font-number text-[44px] leading-[48px]">{area(picked ? picked.n : all)}<span className="ml-1 font-sans text-sm font-semibold">km²</span></p>
          {percent != null && <p className="text-[13px] font-semibold text-[#F9DFC4]">집 둘레 {EXPLORE_KM}km의 {percent < 10 ? percent.toFixed(1) : Math.round(percent)}% 탐험</p>}
        </div>
      <ul className="no-scrollbar mt-1 max-h-40 overflow-y-auto">
        {rows.map(({ m, n }, rank) => (
          <li key={m.id} className="flex items-center gap-1">
            <span className="w-5 text-center font-number text-lg text-[#F9DFC4]">{rank + 1}</span>
            <button type="button" aria-pressed={who === m.id} onClick={() => setWho(who === m.id ? null : m.id)} className={`flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full px-1 text-left ${who === m.id ? 'bg-white/15' : ''}`}>
              <Avatar member={m} size={34} />
              <span className="w-16 truncate text-sm font-bold">{m.nickname}</span>
              <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-accent" style={{ width: `${(n / max) * 100}%` }} /></span>
              <span className="w-14 text-right font-number text-lg leading-none">{area(n)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
