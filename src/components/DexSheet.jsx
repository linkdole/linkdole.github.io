import { ArrowUp, Map as MapIcon, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { bossesAround, cellStyle, isLost, isNewYear, monster, monstersAround, MONSTERS, reachNow, readMon, SPECIAL } from '../services/monsters.js';
import { LOCALS } from '../services/regions.js';
import { distanceLabel } from '../services/time.js';
import BadgeBoard, { NextBadge } from './BadgeBoard.jsx';
import LocalDex, { Told } from './LocalDex.jsx';
import RankChart from './RankChart.jsx';
import { Sheet } from './ui.jsx';

const RARES = [...SPECIAL, ...MONSTERS.filter((m) => m.rare)]; // 새해, 대장, 양도 여기에 든다
const PLAIN = MONSTERS.filter((m) => !m.rare).sort((a, b) => (b.id >= 1000) - (a.id >= 1000) || a.id - b.id);
const TABS = [['mon', '내 몬스터'], ['here', '지역'], ['badge', '배지']];
/** 누르면 나오는 카드: 이름과 마릿수. 아무 데나 누르면 닫힌다 */
function Card({ id, n, onClose }) {
  const m = monster(id);
  return createPortal(
    <button type="button" onClick={onClose} aria-label="닫기" className="fixed inset-0 z-[3000] grid w-full place-items-center bg-deep/60 text-ink">
      <span role="status" className={`peek-card ${m.rare || m.event || m.yang ? 'rare' : ''}`}>
        <span style={cellStyle(id, 180)} aria-hidden="true" />
        <span className="mt-1 text-[26px] leading-8 font-extrabold">{m.name}</span>
        <span className="text-[17px] font-semibold">{n}마리</span>
      </span>
    </button>, document.body);
}

/** 칸에는 그림만. 이름과 마릿수는 누르면 나온다 */
const DexItem = ({ m, n, size, onPick }) => (
  <li className="dex"><button type="button" onClick={() => onPick(m.id)} aria-label={`${m.name}, ${n}마리`} className="dex-icon grid aspect-square w-full place-items-center rounded-[12px]"><span aria-hidden="true" style={cellStyle(m.id, size)} /></button></li>
);

/** 마지막 몬스터 옆 빈자리(좁으면 아랫줄)에서 더 잡아 보라고 부추긴다 */
const ROW = 8;
const CHEERS = ['계속 잡아 보세요!', '다음은 누구일까요?', '한 마리 더 어때요?', '도감을 더 채워 봐요!'];
function Cheer({ shown, left }) {
  const room = (ROW - (shown % ROW)) % ROW;
  return <li style={{ gridColumn: `span ${room >= 3 ? room : ROW}` }} className="flex min-h-[40px] flex-col items-center justify-center rounded-[12px] border-2 border-dashed border-accent/60 px-2 py-0.5 text-center"><span className="text-[14px] leading-[17px] font-extrabold text-[#a8480d]">{CHEERS[shown % CHEERS.length]}</span><span className="text-[12px] leading-[15px] font-semibold">{left}종류가 기다려요</span></li>;
}

/** 잡은 것만 놓는 칸. 귀한 것은 크게(big), 보통은 한 줄에 여섯. 길면 접는다 */
function Shelf({ tag, title, total, list, all, big, cols = ROW, size, max, more, onPick, empty, children }) {
  const [whole, setWhole] = useState(false);
  return (
    <section className={`mt-3 ${big ? `shelf ${tag} rounded-sheet p-3` : ''}`}>
      <h3 className="mb-2 flex items-center gap-1.5 text-[17px] font-extrabold">{big && <Star size={17} fill="currentColor" strokeWidth={0} />}{title}<span className="ml-auto text-[15px]">{list.length}{total ? ` / ${total}` : '종류'}</span></h3>
      {list.length > 0 ? <ul className="dex-list grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>{(whole ? list : list.slice(0, max)).map((m) => <DexItem key={m.id} m={m} n={all[m.id]} size={size} onPick={onPick} />)}{more && (whole || list.length <= max) && <Cheer shown={list.length} left={more} />}</ul> : <p className="text-[14px] leading-5 font-semibold">{empty}</p>}
      {list.length > max && <button type="button" aria-expanded={whole} onClick={() => setWhole(!whole)} className={`mt-2 min-h-[46px] w-full rounded-card text-[15px] font-bold ${big ? 'bg-white/80 text-ink' : 'bg-paper'}`}>{whole ? '접기' : `${list.length - max}종류 더 보기`}</button>}
      {children}
    </section>
  );
}

/** 몬스터 도감: 이번 달 가족 순위와 잡은 것들 */
export default function DexSheet({ walk, group, won, members, uid, mon, me, why, now, onClose }) {
  const mine = readMon(mon, now);
  const [pick, setPick] = useState(null);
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
      <Shelf big cols={6} size={48} tag="epic" title="초희귀" total={LOCALS.length} max={24} all={mine.all} onPick={setPick} list={LOCALS.filter((m) => mine.all[m.id])} empty="아직 없어요"><p className="mt-4 mb-1 text-center text-[14px] leading-5 font-semibold">그곳에 가야 잡혀요</p></Shelf>
      <Shelf big cols={7} size={41} tag="gold" title="희귀" total={RARES.length} max={42} all={mine.all} onPick={setPick} list={RARES.filter((m) => mine.all[m.id])} empty="별이 붙은 몬스터를 빠르게 일곱 번 누르면 잡혀요">
        <p className="mt-4 mb-1 text-center text-[14px] leading-[21px] font-semibold text-balance break-keep"><b>대장</b>은 가족 둘이 모여 문제를 맞혀야 잡힙니다{boss && <><br />가장 가까운 대장까지 {distanceLabel(boss.m)}</>}{isNewYear(now) && <><br />새해 몬스터와 부대장은 오늘 하루만 나와요</>}</p>
      </Shelf>
      <Shelf title="보통" size={38} max={96} more={PLAIN.filter((m) => !mine.all[m.id]).length} all={mine.all} onPick={setPick} list={PLAIN.filter((m) => mine.all[m.id])} empty="지도에서 몬스터를 잡아 보세요" />
      <p className="mt-2 text-center text-[13px] text-muted">누르면 이름과 마릿수가 나와요</p>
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
      {pick != null && (monster(pick).local ? <Told id={pick} n={mine.all[pick]} onClose={() => setPick(null)} /> : <Card id={pick} n={mine.all[pick]} onClose={() => setPick(null)} />)}
    </Sheet>
  );
}
