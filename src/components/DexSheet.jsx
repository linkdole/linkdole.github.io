import { ArrowUp, Map as MapIcon, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { bossesAround, cellStyle, isLost, isNewYear, monster, monstersAround, MONSTERS, reachNow, readMon, SPECIAL } from '../services/monsters.js';
import { LOCALS } from '../services/regions.js';
import { distanceLabel } from '../services/time.js';
import BadgeBoard, { NextBadge } from './BadgeBoard.jsx';
import LocalDex from './LocalDex.jsx';
import RankChart from './RankChart.jsx';
import { Sheet } from './ui.jsx';

const RARES = [...SPECIAL, ...MONSTERS.filter((m) => m.rare)]; // 새해, 대장, 양도 여기에 든다
const PLAIN = MONSTERS.filter((m) => !m.rare).sort((a, b) => (b.id >= 1000) - (a.id >= 1000) || a.id - b.id);
const TABS = [['mon', '내 몬스터'], ['here', '지역'], ['badge', '배지']];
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
      <div className={`peek-card ${m.local ? 'epic' : m.rare || m.event ? 'rare' : ''}`}>
        <span style={cellStyle(id, 190)} aria-hidden="true" />
        <span className="mt-1 text-[26px] leading-8 font-extrabold">{n || m.boss || m.event || m.yang ? m.name : '???'}</span>{n && m.say && <span lang={m.lang} className="text-center text-[18px] leading-6 font-bold">{m.say}</span>}
        <span className="text-[15px] font-semibold text-muted">{n ? `${n}마리 잡았어요` : m.solo ? '부대장. 1월 1일에만 나와요' : m.boss ? m.event ? '새해 대장. 1월 1일에 가족 둘이 잡아요' : '대장. 가족 둘이 모여야 잡혀요' : m.event ? '1월 1일에만 나와요' : m.yang ? '2027년 1월에만 나와요' : m.rare ? '희귀. 잡으면 이름을 알 수 있어요' : '잡으면 이름을 알 수 있어요'}</span>
      </div>
    </div>, document.body);
}

function DexItem({ m, n, big }) {
  const gold = !m.local && (m.rare || m.event || m.yang);
  return (
    <li data-mon={m.id} className={`dex flex flex-col items-center rounded-[14px] pt-1 pb-1 text-center ${m.local ? 'local-open' : gold ? (n ? 'dex-rare' : 'bg-[#fbe9b7]') : 'bg-paper'}`}>
      {gold && n && <span className="dex-star" aria-label={m.event ? '새해 한정' : m.yang ? '1월 한정' : '희귀'}><Star size={10} fill="currentColor" strokeWidth={0} /></span>}
      <span aria-hidden="true" style={cellStyle(m.id, big ? 56 : 46, !n)} />
      <span className={`px-px font-bold break-keep ${big ? 'text-[12.5px] leading-[15px]' : 'text-[12px] leading-[14px]'}`}>{n || m.boss || m.event || m.yang ? m.name : m.rare ? '희귀' : '?'}</span>
      <span className="text-[11px] leading-[14px] font-semibold text-muted">{n ? `${n}마리` : m.solo ? '부대장' : m.boss ? '둘이서' : m.event ? '1월 1일' : m.yang ? '1월 한 달' : ''}</span>
    </li>
  );
}

/** 마지막 몬스터 옆 빈자리(좁으면 아랫줄)에서 더 잡아 보라고 부추긴다 */
const CHEERS = ['계속 잡아 보세요!', '다음은 누구일까요?', '한 마리 더 어때요?', '도감을 더 채워 봐요!'];
function Cheer({ shown, left }) {
  const room = (6 - (shown % 6)) % 6;
  return <li style={{ gridColumn: `span ${room >= 3 ? room : 6}` }} className="flex min-h-[64px] flex-col items-center justify-center rounded-[14px] border-2 border-dashed border-accent/60 px-2 py-1.5 text-center"><span className="text-[16px] leading-5 font-extrabold text-[#a8480d]">{CHEERS[shown % CHEERS.length]}</span><span className="text-[13px] leading-[18px] font-semibold">{left}종류가 기다려요</span></li>;
}

/** 잡은 것만 놓는 칸. 귀한 것은 크게(big), 보통은 한 줄에 여섯. 길면 접는다 */
function Shelf({ tag, title, total, list, all, big, max, more, press, empty, children }) {
  const [whole, setWhole] = useState(false);
  return (
    <section className={`mt-3 ${big ? `shelf ${tag} rounded-sheet p-3` : ''}`}>
      <h3 className="mb-2 flex items-center gap-1.5 text-[17px] font-extrabold">{big && <Star size={17} fill="currentColor" strokeWidth={0} />}{title}<span className="ml-auto text-[15px]">{list.length}{total ? ` / ${total}` : '종류'}</span></h3>
      {list.length > 0 ? <ul {...press} className={`dex-list grid ${big === 5 ? 'grid-cols-5' : 'grid-cols-6'} gap-1`}>{(whole ? list : list.slice(0, max)).map((m) => <DexItem key={m.id} m={m} n={all[m.id]} big={big === 5} />)}{more && (whole || list.length <= max) && <Cheer shown={list.length} left={more} />}</ul> : <p className="text-[14px] leading-5 font-semibold">{empty}</p>}
      {list.length > max && <button type="button" aria-expanded={whole} onClick={() => setWhole(!whole)} className={`mt-2 min-h-[46px] w-full rounded-card text-[15px] font-bold ${big ? 'bg-white/80 text-ink' : 'bg-paper'}`}>{whole ? '접기' : `${list.length - max}종류 더 보기`}</button>}
      {children}
    </section>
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
  const [tab, setTab] = useState('mon');
  return (
    <Sheet title="몬스터 도감" icon="./rank/monster.webp" onClose={onClose} tall>
      <div ref={list0} role="tablist" aria-label="도감 나누기" className="dex-tabs mb-3.5 grid grid-cols-[1.25fr_1fr_1fr] gap-1.5 rounded-full p-1">
        {TABS.map(([k, name]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className="flex min-h-[50px] items-center justify-center gap-1 rounded-full text-[16px] font-extrabold whitespace-nowrap"><img src={`./btn/tab-${k}.webp`} alt="" className="h-[30px] w-auto" />{name}</button>)}
      </div>
      {tab === 'mon' && <>
      <RankChart rank={rank} month={new Date(now).getMonth() + 1} />
      <p className="mt-2 text-center text-[14px] leading-5 font-semibold text-muted">{why || (next ? next.m <= reachNow(now) ? next.rare ? '희귀가 가까이 있어요. 도망가니 빠르게 일곱 번 누르세요' : '가까이에 있어요. 지도에서 세 번 누르면 잡힙니다' : `가장 가까운 몬스터까지 ${distanceLabel(next.m)}` : '세 시간마다 새로 나옵니다')}</p>
      <Shelf big={5} tag="epic" title="초희귀" total={LOCALS.length} max={15} all={mine.all} press={press} list={LOCALS.filter((m) => mine.all[m.id])} empty="아직 없어요"><p className="mt-4 mb-1 text-center text-[14px] leading-5 font-semibold">그곳에 가야 잡혀요</p></Shelf>
      <Shelf big tag="gold" title="희귀" total={RARES.length} max={30} all={mine.all} press={press} list={RARES.filter((m) => mine.all[m.id])} empty="별이 붙은 몬스터를 빠르게 일곱 번 누르면 잡혀요">
        <p className="mt-4 mb-1 text-center text-[14px] leading-[21px] font-semibold text-balance break-keep"><b>대장</b>은 가족 둘이 모여 문제를 맞혀야 잡힙니다{boss && <><br />가장 가까운 대장까지 {distanceLabel(boss.m)}</>}{isNewYear(now) && <><br />새해 몬스터와 부대장은 오늘 하루만 나와요</>}</p>
      </Shelf>
      <Shelf title="보통" max={60} more={PLAIN.filter((m) => !mine.all[m.id]).length} all={mine.all} press={press} list={PLAIN.filter((m) => mine.all[m.id])} empty="지도에서 몬스터를 잡아 보세요" />
      <p className="mt-2 text-center text-[13px] text-muted">누르고 있으면 크게 보여요</p>
      </>}
      {tab === 'here' && <LocalDex all={mine.all} me={me} />}
      {tab === 'badge' && <>
      <NextBadge mon={mine} />
      <BadgeBoard mon={mine} won={won} walk={walk} sharing={group.sharing} />
      </>}
      <div className="pointer-events-none sticky bottom-[calc(4px+env(safe-area-inset-bottom))] z-10 mt-3 flex justify-center gap-2">
        {deep && <button type="button" onClick={goTop} className="pointer-events-auto flex h-[52px] items-center gap-1.5 rounded-full bg-card px-5 font-bold shadow-lg shadow-deep/30"><ArrowUp size={19} />맨 위로</button>}
        <button type="button" onClick={onClose} className="pointer-events-auto flex h-[52px] items-center gap-1.5 rounded-full bg-deep px-6 font-bold text-white shadow-lg shadow-deep/30"><MapIcon size={19} />지도로</button>
      </div>
      {peek != null && <Peek id={peek} n={mine.all[peek]} />}
    </Sheet>
  );
}
