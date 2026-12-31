import { useEffect, useState } from 'react';
import { cellStyle, isYang, YANG, yangEnd, yangOver, yangRank, yangRound } from '../services/monsters.js';
import Party from './Party.jsx';
import { Avatar, Button } from './ui.jsx';

const left = (now) => { const h = Math.ceil((yangEnd(now) - now) / 3600_000); return h <= 24 ? `${h}시간 남음` : `${Math.ceil(h / 24)}일 남음`; };
/** 지난 판 1등. 아무도 못 잡았으면 없음 */
const lastBest = (members, uid, mon, now) => { const [best] = yangRank(members, uid, mon, yangRound(now) - 1); return best?.n ? best : null; };

/** '다 같이' 창의 양 순위 */
export function YangRank({ members, uid, mon, now }) {
  const over = yangOver(now);
  if (!isYang(now) && !over) return null;
  const rank = yangRank(members, uid, mon, yangRound(now) - (over ? 1 : 0));
  const best = !over && lastBest(members, uid, mon, now);
  const top = Math.max(1, rank[0]?.n || 0);
  return (
    <section className="play-yang mb-3 rounded-sheet p-4 text-ink">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-[24px] leading-8 font-extrabold">양을 잡아라</h3>
          <p className="mt-0.5 text-[15px] leading-[21px] font-semibold">{over ? rank[0]?.n ? `마지막 1등은 ${rank[0].m.nickname}! 커피 한 잔의 주인공입니다` : '이벤트가 끝났습니다' : `이번 주 1등에게 커피 한 잔. ${left(now)}`}</p>
        </div>
        <span className="shrink-0" style={cellStyle(4001, 92)} aria-hidden="true" />
      </div>
      {best && <p className="mt-3 flex items-center gap-2 rounded-card bg-white/60 px-3 py-2 text-[15px] font-bold"><Avatar member={best.m} size={32} />지난주 1등 {best.m.nickname}, {best.n}마리</p>}
      <ol className="mt-3 space-y-2">
        {rank.map(({ m, n, gold }, i) => (
          <li key={m.id} className="flex items-center gap-2.5">
            <span className="w-5 text-center font-number text-[19px]">{n ? i + 1 : ''}</span>
            <Avatar member={m} size={40} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between text-[15px] leading-5 font-bold"><span className="truncate">{m.nickname}{gold > 0 && <span className="ml-1.5 text-[13px] font-semibold">황금 {gold}</span>}</span><span className="shrink-0"><span className="font-number text-[20px] font-normal">{n}</span>마리</span></span>
              <span className="mt-1 block h-2.5 overflow-hidden rounded-full bg-white/60"><span className="block h-full rounded-full bg-[#a5371f] transition-[width] duration-700" style={{ width: `${(n / top) * 100}%` }} /></span>
            </span>
          </li>
        ))}
      </ol>
      {!over && <p className="mt-3 text-[13px] leading-[19px] font-semibold">황금 양은 한 마리를 세 마리로 칩니다. 같은 수면 먼저 채운 사람이 앞입니다. 월요일마다 0마리부터 새로 시작합니다.</p>}
    </section>
  );
}

const once = (key) => { try { if (localStorage.getItem(key)) return false; localStorage.setItem(key, '1'); return true; } catch { return false; } };
/** 이벤트를 알리는 그림(폰마다 한 번)과, 월요일마다 지난주 1등 축하(그룹마다 한 번) */
export function YangNews({ gid, members, uid, mon, now, quiet }) {
  const [show, setShow] = useState(null);
  const [start, over] = [isYang(now), yangOver(now)];
  useEffect(() => {
    if (quiet || show || !gid || !members.length || document.querySelector('.wish-open')) return; // 새해 소원 화면이 떠 있으면 다음에
    if (start && once('kkiri.yang.week')) { setShow({ start: true }); return; }
    const best = (start || over) && lastBest(members, uid, mon, now);
    if (best && once(`kkiri.yang.${gid}.${yangRound(now)}`)) setShow(best);
  }, [quiet, start, over, gid, members.length, now]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!show?.m) return undefined;
    const t = setTimeout(() => setShow(null), 5700);
    return () => clearTimeout(t);
  }, [show]);
  if (!show) return null;
  if (show.m) return <Party who={show.m} word="지난주 1등!" text={`${show.m.nickname}, 양 ${show.n}마리. 커피 한 잔!`} bits={['🎉', '☕', '⭐']} />;
  return (
    <div role="dialog" aria-modal="true" aria-label="양을 잡아라 이벤트" className="fixed inset-0 z-[2900] grid place-items-center bg-deep/60 p-5">
      <div className="play-yang yang-pop w-full max-w-[350px] overflow-hidden rounded-[34px] px-5 pt-6 pb-5 text-center text-ink">
        <p className="text-[16px] font-bold">양띠 해 1월 한 달</p>
        <h2 className="font-number text-[46px] leading-[54px]">양을 잡아라</h2>
        <div aria-hidden="true" className="mt-3 flex items-end justify-center -space-x-3.5 *:shrink-0"><span style={cellStyle(4000, 62)} /><span style={cellStyle(4003, 62)} /><span className="relative z-10" style={cellStyle(4001, 112)} /><span style={cellStyle(4004, 62)} /><span style={cellStyle(4002, 62)} /></div>
        <p className="mt-3 text-[19px] leading-7 font-extrabold">매주 가장 많이 잡은 사람에게<br />커피 한 잔!</p>
        <p className="mx-auto mt-3 flex w-fit items-center gap-1 rounded-full bg-white/70 py-1 pr-4 pl-1.5 text-[15px] font-bold *:shrink-0"><span style={cellStyle(4005, 40)} aria-hidden="true" />황금 양은 세 마리로 쳐요</p>
        <p className="mt-3 text-[14px] leading-5 font-semibold text-balance">월요일마다 새로 시작합니다.{yangRound(now) === 0 && ' 첫 판은 1월 3일까지!'}<br />순위는 &lsquo;다 같이&rsquo;에서 봅니다.</p>
        <Button className="mt-4 h-14 w-full text-[18px]" onClick={() => setShow(null)}>잡으러 가기</Button>
      </div>
    </div>
  );
}
