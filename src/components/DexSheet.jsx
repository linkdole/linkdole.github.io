import { Star } from 'lucide-react';
import { cellStyle, isLost, monstersAround, MONSTERS, REACH, readMon } from '../services/monsters.js';
import { distanceLabel } from '../services/time.js';
import { Avatar, Sheet } from './ui.jsx';

/** 몬스터 도감: 이번 달 가족 순위와 잡은 것들 */
export default function DexSheet({ members, uid, mon, me, why, now, onClose }) {
  const mine = readMon(mon, now);
  const rank = members.map((m) => {
    const { n, stars } = m.id === uid ? mine : readMon(m.mon, now);
    return { m, n, stars };
  }).sort((a, b) => b.n - a.n);
  const top = Math.max(1, rank[0]?.n || 0);
  const next = !why && me && monstersAround(me, now).find((x) => !mine.got.includes(x.key) && !isLost(x.key));
  const list = [...MONSTERS].sort((a, b) => Boolean(mine.all[b.id]) - Boolean(mine.all[a.id]) || (b.id >= 1000) - (a.id >= 1000) || a.id - b.id);
  return (
    <Sheet title="몬스터 도감" onClose={onClose} tall>
      <p className="mb-3 text-[15px] font-semibold text-muted">{why || (next ? next.m <= REACH ? next.rare ? '희귀가 가까이 있어요. 도망가니 빠르게 일곱 번 누르세요' : '가까이에 있어요. 지도에서 세 번 누르면 잡힙니다' : `가장 가까운 몬스터까지 ${distanceLabel(next.m)}` : '세 시간마다 새로 나옵니다')}</p>
      <section className="rounded-card bg-deep px-4 py-3 text-white">
        <h3 className="mb-2 font-bold">{new Date(now).getMonth() + 1}월 1등에게 커피 한 잔</h3>
        <ul className="space-y-1.5">
          {rank.map((r) => (
            <li key={r.m.id} className="flex items-center gap-2 text-[15px] font-bold">
              <Avatar member={r.m} size={30} /><span className="w-16 truncate">{r.m.nickname}</span>
              <span className="h-2.5 flex-1"><span className="block h-full rounded-full bg-accent" style={{ width: `${(r.n / top) * 100}%` }} /></span>
              {r.stars > 0 && <span className="flex items-center gap-0.5 text-[#ffd65c]" aria-label={`희귀 ${r.stars}종류`}><Star size={15} fill="currentColor" strokeWidth={0} /><span className="font-number text-[17px]">{r.stars}</span></span>}
              <span className="min-w-5 text-right font-number text-[19px]">{r.n}</span>
            </li>
          ))}
        </ul>
      </section>
      <h3 className="mt-5 mb-2 flex items-baseline justify-between font-bold">내가 모은 것<span><span className="font-number text-xl">{mine.kinds}</span> / {MONSTERS.length}</span></h3>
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
