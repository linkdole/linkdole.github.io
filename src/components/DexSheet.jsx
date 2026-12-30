import { Star } from 'lucide-react';
import { cellStyle, isLost, monstersAround, MONSTERS, REACH, readMon } from '../services/monsters.js';
import { distanceLabel } from '../services/time.js';
import RankChart from './RankChart.jsx';
import { Sheet } from './ui.jsx';

/** 몬스터 도감: 이번 달 가족 순위와 잡은 것들 */
export default function DexSheet({ members, uid, mon, me, why, now, onClose }) {
  const mine = readMon(mon, now);
  const rank = members.map((m) => {
    const { n, rares } = m.id === uid ? mine : readMon(m.mon, now);
    return { m, n, rares };
  }).sort((a, b) => b.n - a.n || b.rares - a.rares);
  const next = !why && me && monstersAround(me, now).find((x) => !mine.got.includes(x.key) && !isLost(x.key));
  const list = [...MONSTERS].sort((a, b) => Boolean(mine.all[b.id]) - Boolean(mine.all[a.id]) || (b.id >= 1000) - (a.id >= 1000) || a.id - b.id);
  return (
    <Sheet title="몬스터 도감" onClose={onClose} tall>
      <div className="mb-3 flex items-center gap-4">
        <img src="./rank/badge.webp" alt="" className="-my-1 h-[128px] w-auto shrink-0 drop-shadow-[0_6px_8px_rgb(43_24_51/0.25)]" />
        <div className="min-w-0">
          <p className="font-number text-[34px] leading-9">{mine.kinds}<span className="font-sans text-[15px] font-bold text-muted"> / {MONSTERS.length}종류</span></p>
          <p className="mt-1 text-[15px] leading-[21px] font-semibold text-muted">{why || (next ? next.m <= REACH ? next.rare ? '희귀가 가까이 있어요. 도망가니 빠르게 일곱 번 누르세요' : '가까이에 있어요. 지도에서 세 번 누르면 잡힙니다' : `가장 가까운 몬스터까지 ${distanceLabel(next.m)}` : '세 시간마다 새로 나옵니다')}</p>
        </div>
      </div>
      <RankChart rank={rank} month={new Date(now).getMonth() + 1} />
      <h3 className="mt-5 mb-2 font-bold">내가 모은 것</h3>
      <ul className="grid grid-cols-4 gap-1.5">
        {list.map((m) => {
          const n = mine.all[m.id];
          return (
            <li key={m.id} className={`dex flex flex-col items-center rounded-card pt-1 pb-1.5 text-center ${m.rare ? (n ? 'dex-rare' : 'bg-[#fbe9b7]') : 'bg-paper'}`}>
              {m.rare && n && <span className="dex-star" aria-label="희귀"><Star size={14} fill="currentColor" strokeWidth={0} /></span>}
              <span aria-hidden="true" style={cellStyle(m.id, 64, !n)} />
              <span className="text-[13px] leading-4 font-bold">{n ? m.name : m.rare ? '희귀' : '?'}</span>
              <span className="h-4 text-[12px] leading-4 font-semibold text-muted">{n ? `${n}마리` : ''}</span>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
