import { ArrowUp, Map as MapIcon, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { bossesAround, cellStyle, isLost, isNewYear, monster, monstersAround, MONSTERS, reachNow, readMon, SPECIAL } from '../services/monsters.js';
import { distanceLabel } from '../services/time.js';
import BadgeBoard, { NextBadge } from './BadgeBoard.jsx';
import LocalDex from './LocalDex.jsx';
import RankChart from './RankChart.jsx';
import { Sheet } from './ui.jsx';

/** 도감에서 누르고 있는 동안만 진짜 모습을 크게 보여 준다. 밀어서 넘길 때는 번쩍이지 않게 조금 기다린다 */
function usePeek() {
  const [id, setId] = useState(null);
  const wait = useRef(0);
  const hide = () => { clearTimeout(wait.current); setId(null); };
  useEffect(() => {
    window.addEventListener('blur', hide);
    return () => { window.removeEventListener('blur', hide); clearTimeout(wait.current); };
  }, []);
  const press = (e) => {
    const at = e.isPrimary && e.target.closest('[data-mon]')?.dataset.mon;
    clearTimeout(wait.current);
    if (at) wait.current = setTimeout(() => setId(Number(at)), 130);
  };
  return [id, { onPointerDown: press, onPointerUp: hide, onPointerCancel: hide, onPointerLeave: hide, onContextMenu: (e) => e.preventDefault() }];
}

function Peek({ id, n }) {
  const m = monster(id);
  return createPortal(
    <div className="peek" role="status">
      <div className={`peek-card ${m.rare || m.event ? 'rare' : ''}`}>
        <span style={cellStyle(id, 190)} aria-hidden="true" />
        <span className="mt-1 text-[26px] leading-8 font-extrabold">{n || m.boss || m.event || m.yang ? m.name : '???'}</span>
        <span className="text-[15px] font-semibold text-muted">{n ? `${n}마리 잡았어요` : m.solo ? '부대장. 1월 1일에만 나와요' : m.boss ? m.event ? '새해 대장. 1월 1일에 가족 둘이 잡아요' : '대장. 가족 둘이 모여야 잡혀요' : m.event ? '1월 1일에만 나와요' : m.yang ? '2027년 1월에만 나와요' : m.rare ? '희귀. 잡으면 이름을 알 수 있어요' : '잡으면 이름을 알 수 있어요'}</span>
      </div>
    </div>, document.body);
}

function DexItem({ m, n }) {
  const gold = m.rare || m.event || m.yang;
  return (
    <li data-mon={m.id} className={`dex flex flex-col items-center rounded-card pt-1 pb-1.5 text-center ${gold ? (n ? 'dex-rare' : 'bg-[#fbe9b7]') : 'bg-paper'}`}>
      {gold && n && <span className="dex-star" aria-label={m.event ? '새해 한정' : m.yang ? '1월 한정' : '희귀'}><Star size={14} fill="currentColor" strokeWidth={0} /></span>}
      <span aria-hidden="true" style={cellStyle(m.id, 64, !n)} />
      <span className="text-[13px] leading-4 font-bold">{n || m.boss || m.event || m.yang ? m.name : m.rare ? '희귀' : '?'}</span>
      <span className="h-4 text-[12px] leading-4 font-semibold text-muted">{n ? `${n}마리` : m.solo ? '부대장' : m.boss ? '둘이서' : m.event ? '1월 1일' : m.yang ? '1월 한 달' : ''}</span>
    </li>
  );
}

/** 몬스터 도감: 이번 달 가족 순위와 잡은 것들 */
export default function DexSheet({ walk, group, won, members, uid, mon, me, why, now, onClose }) {
  const mine = readMon(mon, now);
  const [peek, press] = usePeek();
  // 조금 내려가면 '맨 위로' 가 나온다
  const list0 = useRef(null);
  const [deep, setDeep] = useState(false);
  useEffect(() => {
    const box = list0.current.closest('[role=dialog]');
    const on = () => setDeep(box.scrollTop > 420);
    box.addEventListener('scroll', on, { passive: true });
    return () => box.removeEventListener('scroll', on);
  }, []);
  const goTop = () => list0.current.closest('[role=dialog]').scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const rank = members.map((m) => {
    const { n, rares } = m.id === uid ? mine : readMon(m.mon, now);
    return { m, n, rares };
  }).sort((a, b) => b.n - a.n || b.rares - a.rares);
  const boss = !why && me && bossesAround(me, now).find((x) => !x.solo && !mine.got.includes(x.key) && !isLost(x.key));
  const next = !why && me && monstersAround(me, now).find((x) => !mine.got.includes(x.key) && !isLost(x.key));
  const list = [...MONSTERS].sort((a, b) => Boolean(mine.all[b.id]) - Boolean(mine.all[a.id]) || (b.id >= 1000) - (a.id >= 1000) || a.id - b.id);
  return (
    <Sheet title="몬스터 도감" icon="./rank/monster.webp" onClose={onClose} tall>
      <RankChart rank={rank} month={new Date(now).getMonth() + 1} />
      <NextBadge mon={mine} />
      <p className="mt-2 text-center text-[14px] leading-5 font-semibold text-muted">{why || (next ? next.m <= reachNow(now) ? next.rare ? '희귀가 가까이 있어요. 도망가니 빠르게 일곱 번 누르세요' : '가까이에 있어요. 지도에서 세 번 누르면 잡힙니다' : `가장 가까운 몬스터까지 ${distanceLabel(next.m)}` : '세 시간마다 새로 나옵니다')}</p>
      <BadgeBoard mon={mine} won={won} walk={walk} sharing={group.sharing} />
      <LocalDex all={mine.all} me={me} />
      <h3 className="mt-5 mb-1 font-bold">특별한 몬스터</h3>
      <p className="mb-2 text-[14px] leading-5 text-muted"><b className="text-ink">대장</b>은 가족 둘이 같은 곳에 모여 문제 세 개를 맞혀야 잡힙니다.{boss ? ` 가장 가까운 대장까지 ${distanceLabel(boss.m)}.` : ''} <b className="text-ink">새해 몬스터</b>는 {isNewYear(now) ? '오늘 하루만' : '1월 1일 하루만'} 나오고, <b className="text-ink">부대장</b>은 혼자서도 되지만 문제 두 개를 맞혀야 합니다.</p>
      <ul {...press} className="dex-list grid grid-cols-4 gap-1.5">
        {SPECIAL.map((m) => <DexItem key={m.id} m={m} n={mine.all[m.id]} />)}
      </ul>
      <h3 className="mt-5 mb-2 font-bold">내가 모은 것 {mine.kinds} / {MONSTERS.length}<span className="ml-2 text-[13px] font-semibold text-muted">누르고 있으면 모습이 보여요</span></h3>
      <ul ref={list0} {...press} className="dex-list grid grid-cols-4 gap-1.5">
        {list.map((m) => <DexItem key={m.id} m={m} n={mine.all[m.id]} />)}
      </ul>
      <div className="pointer-events-none sticky bottom-[calc(4px+env(safe-area-inset-bottom))] z-10 mt-3 flex justify-center gap-2">
        {deep && <button type="button" onClick={goTop} className="pointer-events-auto flex h-[52px] items-center gap-1.5 rounded-full bg-card px-5 font-bold shadow-lg shadow-deep/30"><ArrowUp size={19} />맨 위로</button>}
        <button type="button" onClick={onClose} className="pointer-events-auto flex h-[52px] items-center gap-1.5 rounded-full bg-deep px-6 font-bold text-white shadow-lg shadow-deep/30"><MapIcon size={19} />지도로</button>
      </div>
      {peek != null && <Peek id={peek} n={mine.all[peek]} />}
    </Sheet>
  );
}
