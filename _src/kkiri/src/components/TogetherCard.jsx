import { useEffect, useState } from 'react';
import { togetherMinutes } from '../services/insights.js';
import { weekTrack } from '../services/week.js';
import { Avatar } from './ui.jsx';

const label = (min) => (min < 60 ? [min, '분'] : [Math.round(min / 60), '시간']);

async function weekTogether(store, gid, uid, others) {
  const mine = await weekTrack(store, gid, uid);
  const value = {};
  if (mine.length) await Promise.all(others.map(async (m) => { value[m.id] = togetherMinutes(mine, await weekTrack(store, gid, m.id), Date.now()); }));
  return value;
}

/** 최근 7일 동안 누구와 얼마나 같이 있었는지 */
export default function TogetherCard({ store, gid, uid, members }) {
  const others = members.filter((m) => m.id !== uid).slice(0, 8);
  const ids = others.map((m) => m.id).join();
  const [time, setTime] = useState({});
  useEffect(() => {
    let live = true;
    if (ids) weekTogether(store, gid, uid, others).then((v) => live && setTime(v)).catch(() => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, gid, uid, ids]);
  const list = others.filter((m) => time[m.id] >= 10).sort((a, b) => time[b.id] - time[a.id]);
  if (!list.length) return null;
  const top = time[list[0].id];
  return (
    <section className="mb-2 rounded-sheet bg-deep p-4 text-white">
      <h2 className="text-sm font-bold text-[#F9DFC4]">최근 7일 나와 함께한 시간</h2>
      <ul className="mt-2 space-y-2">
        {list.map((m) => {
          const [n, unit] = label(time[m.id]);
          return (
            <li key={m.id} className="flex items-center gap-3">
              <Avatar member={m} size={40} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2"><span className="truncate font-bold">{m.nickname}</span><span className="shrink-0 font-number text-xl leading-6">{n}<span className="ml-0.5 font-sans text-xs font-semibold">{unit}</span></span></div>
                <div className="mt-1 h-2 rounded-full bg-white/15"><div className="h-2 rounded-full bg-accent" style={{ width: `${Math.max(4, (time[m.id] / top) * 100)}%` }} /></div>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-2.5 text-xs text-white/70">저장된 경로로 어림한 시간입니다</p>
    </section>
  );
}
