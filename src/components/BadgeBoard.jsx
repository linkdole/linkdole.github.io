import { useState } from 'react';
import { badgeOf, badgeState, EACH, man, RARES, WALKS, walkState } from '../services/badges.js';
import { FEATS } from '../services/feats.js';
import { raidBoss } from '../services/play.js';
import Medal, { BossMedal, WalkMedal } from './Medal.jsx';

const FEW = 12;
const Name = ({ children }) => <span className="mt-1 w-full truncate text-[12px] leading-4 font-bold">{children}</span>;

/** 지금 채우는 배지 */
export function NextBadge({ mon }) {
  const { done, now, rares, next } = badgeState(mon);
  return (
    <section className="badge-top mt-2.5 flex items-center gap-3.5 rounded-card px-4 py-3">
      <Medal n={done + 1} fill={now / EACH} size={58} />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between font-bold"><span className="truncate">{next.name}</span><span className="shrink-0 font-number text-[22px] leading-7 font-normal">{now}<span className="font-sans text-[14px] font-bold text-muted"> / {EACH}</span></span></p>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${(now / EACH) * 100}%` }} /></div>
        <p className="mt-1.5 text-[13px] leading-[18px] font-semibold text-muted">{EACH - now}마리 더 잡으면 완성. {rares >= RARES ? '희귀 별도 붙어요!' : `희귀 ${RARES}마리면 별이 붙어요 (${rares}/${RARES})`}</p>
      </div>
    </section>
  );
}

const Step = ({ w, state, rate }) => (
  <li className="flex flex-col items-center text-center">
    <WalkMedal w={w} state={state} rate={rate} size={34} />
    <span className={`mt-1.5 text-[12px] leading-4 font-bold ${state === 'lock' ? 'text-muted' : ''}`}>{man(w.goal)}</span>
  </li>
);
/** 걸음왕 배지 한 칸. 받기 전에는 그림자와 받는 법만 */
const Feat = ({ f, rate, hidden }) => (
  <li className="flex flex-col items-center px-0.5 text-center">
    <WalkMedal w={f} state={hidden ? 'lock' : 'done'} rate={rate} size={56} />
    {hidden ? <>
      <span className="mt-1 text-[12px] leading-[15px] font-semibold text-balance break-keep">{f.how}</span>
      <span className="mt-1 h-1.5 w-12 overflow-hidden rounded-full bg-line" aria-hidden="true"><span className="walk-bar block h-full rounded-full" style={{ width: `${Math.min(100, rate * 100)}%` }} /></span>
    </> : <><span className="name-plate small -mt-1">{f.name}</span><span className="mt-1 text-[11.5px] leading-[14px] text-muted text-balance break-keep">{f.how}</span></>}
  </li>
);

/** 모은 배지와 걸음 배지 */
export default function BadgeBoard({ mon, won, walk, sharing }) {
  const { done, stars } = badgeState(mon);
  const [all, setAll] = useState(false);
  const list = Array.from({ length: done }, (_, i) => done - i);
  const steps = walk?.month || 0;
  const w = walkState(steps);
  const got = walk?.got || [];
  const left = walk?.left || [];
  const [more, setMore] = useState(false);
  return (
    <>
      <section className="mt-2.5 rounded-card bg-paper px-4 pt-3 pb-3.5">
        <h3 className="flex items-baseline justify-between font-bold">이번 달 걸음 배지<span className="text-[13px] font-semibold text-muted">오늘 약 {(walk?.today || 0).toLocaleString('ko-KR')}걸음</span></h3>
        <div className="mt-1 flex items-center gap-3">
          <p className="shrink-0 font-number text-[28px] leading-9"><span className="font-sans text-[15px] font-bold text-muted">약 </span>{steps.toLocaleString('ko-KR')}<span className="font-sans text-[15px] font-bold text-muted"> 걸음</span></p>
          <img src="./rank/shoe.webp" alt="" className="h-7 w-auto shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="h-2.5 overflow-hidden rounded-full bg-line"><div className="walk-bar h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(steps ? 4 : 0, w.rate * 100)}%` }} /></div>
          </div>
        </div>
        <p className="mt-0.5 text-[14px] leading-5 font-semibold text-accent-deep">{w.next ? `다음 배지까지 ${w.left.toLocaleString('ko-KR')}걸음` : '이번 달 걸음 배지를 모두 모았어요!'}</p>
        <ul className="walk-tight mt-3 grid grid-cols-8">
          {WALKS.map((x) => <Step key={x.goal} w={x} state={x.i < w.done ? 'done' : x === w.next ? 'now' : 'lock'} rate={w.rate} />)}
        </ul>
      </section>
      <section className="kings mt-2.5 rounded-card px-3 pt-3 pb-3.5">
        <h3 className="flex items-baseline justify-between px-1 font-bold">걸음왕 배지<span className="font-number text-[22px] leading-7 font-normal">{got.length}<span className="font-sans text-[14px] font-bold text-muted"> / {FEATS.length}</span></span></h3>
        <p className="px-1 text-[14px] leading-5 font-semibold text-muted">지금까지 약 {(walk?.total || 0).toLocaleString('ko-KR')}걸음. 순서는 상관없어요</p>
        {got.length > 0 && <ul className="mt-3 grid grid-cols-4 gap-y-3">{(more ? got : got.slice(-4)).map((f) => <Feat key={f.id} f={f} />)}</ul>}
        <h4 className="mt-4 px-1 text-[15px] font-bold">{got.length ? '다음에 받을 수 있는 배지' : '먼저 받을 수 있는 배지'}</h4>
        <ul className="mt-2.5 grid grid-cols-4 gap-y-3">{(more ? left : left.slice(0, 4)).map(({ f, rate }) => <Feat key={f.id} f={f} rate={rate} hidden />)}</ul>
        <button type="button" onClick={() => setMore(!more)} className="mt-3 h-12 w-full rounded-full bg-white font-bold">{more ? '접기' : `${FEATS.length}종 모두 보기`}</button>
        <p className="mt-2.5 px-1 text-[12px] leading-[17px] text-muted">{!sharing && '위치 공유를 켜야 걸음이 쌓입니다. '}끼리를 쓴 뒤로 걸어간 거리로 어림한 걸음입니다</p>
      </section>
      <section className="mt-3">
        <h3 className="mb-2 font-bold">모은 배지 {done + won.length}개</h3>
        {!done && !won.length && <p className="rounded-card bg-paper p-4 text-[15px] text-muted">몬스터 {EACH}마리를 잡으면 첫 배지가 여기에 들어옵니다</p>}
        <ul className="grid grid-cols-6 gap-x-1 gap-y-2.5">
          {won.slice().reverse().slice(0, all ? 99 : 6).map((w) => <li key={w} className="flex flex-col items-center text-center"><BossMedal boss={raidBoss(w)} size={48} /><Name>{Number(w.slice(4, 6))}/{Number(w.slice(6))} 주</Name></li>)}
          {list.slice(0, all ? 400 : FEW).map((n) => <li key={n} className="flex flex-col items-center text-center"><Medal n={n} star={stars.has(n)} size={48} /><Name>{badgeOf(n).name.replace(' 배지', '')}</Name></li>)}
        </ul>
        {(done > FEW || won.length > 6) && <button type="button" onClick={() => setAll(!all)} className="mt-2 h-12 w-full rounded-full bg-tint font-bold">{all ? '접기' : `배지 ${done + won.length}개 모두 보기`}</button>}
      </section>
    </>
  );
}
