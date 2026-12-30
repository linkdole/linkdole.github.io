import { useEffect, useState } from 'react';
import { badgeOf, badgeState, EACH, man, RARES, WALKS } from '../services/badges.js';
import { raidBoss } from '../services/play.js';
import { monthSteps } from '../services/walk.js';
import Medal, { BossMedal, WalkMedal } from './Medal.jsx';

const FEW = 8;
const Name = ({ children }) => <span className="mt-1 w-full truncate text-[13px] leading-4 font-bold">{children}</span>;

/** 지금 채우는 배지. 도감 맨 위에 크게 */
export function NextBadge({ mon, children }) {
  const { done, now, rares, next } = badgeState(mon);
  return (
    <section className="badge-top mb-3 flex items-center gap-4 rounded-card p-4">
      <Medal n={done + 1} fill={now / EACH} size={124} />
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold text-muted">{next.name}</p>
        <p className="font-number text-[40px] leading-[44px]">{now}<span className="font-sans text-[16px] font-bold text-muted"> / {EACH}마리</span></p>
        <p className="mt-1 text-[14px] leading-5 font-semibold">{EACH - now}마리 더 잡으면 배지가 채워져요. {rares >= RARES ? '희귀 별도 붙어요!' : `희귀 ${RARES}마리가 들면 별이 붙어요 (${rares}/${RARES})`}</p>
        {children}
      </div>
    </section>
  );
}

/** 모은 배지와 걸음 배지 */
export default function BadgeBoard({ mon, won, store, gid, uid, sharing }) {
  const { done, stars } = badgeState(mon);
  const [all, setAll] = useState(false);
  const [walk, setWalk] = useState(null);
  useEffect(() => {
    let live = true;
    monthSteps(store, gid, uid).then((v) => live && setWalk(v)).catch(() => {});
    return () => { live = false; };
  }, [store, gid, uid]);
  const list = Array.from({ length: done }, (_, i) => done - i);
  const steps = walk?.month || 0;
  const goal = WALKS.find((g) => steps < g);
  return (
    <>
      <section className="mt-3 rounded-card bg-paper p-4">
        <h3 className="flex items-baseline justify-between font-bold">이번 달 걸음 배지{walk && <span className="text-[14px] font-semibold text-muted">오늘 약 {walk.today.toLocaleString('ko-KR')}걸음</span>}</h3>
        <p className="mt-0.5 font-number text-[30px] leading-9">약 {steps.toLocaleString('ko-KR')}<span className="font-sans text-[15px] font-bold text-muted"> 걸음</span></p>
        <ul className="mt-2 flex justify-between">{WALKS.map((g) => <li key={g}><WalkMedal goal={g} text={man(g)} fill={Math.min(1, steps / g)} /></li>)}</ul>
        <p className="mt-2 text-[13px] leading-[18px] text-muted">{!sharing ? '위치 공유를 켜야 걸음이 쌓입니다. ' : goal ? `${man(goal)}까지 약 ${(goal - steps).toLocaleString('ko-KR')}걸음 남았어요. ` : '이번 달 걸음 배지를 모두 채웠어요! '}걸어간 거리로 어림한 걸음이라 만보기와는 조금 다릅니다</p>
      </section>
      <section className="mt-3">
        <h3 className="mb-2 font-bold">모은 배지 {done + won.length}개</h3>
        {!done && !won.length && <p className="rounded-card bg-paper p-4 text-[15px] text-muted">몬스터 {EACH}마리를 잡으면 첫 배지가 여기에 들어옵니다</p>}
        <ul className="grid grid-cols-4 gap-x-1 gap-y-3">
          {won.slice().reverse().slice(0, all ? 99 : 4).map((w) => <li key={w} className="flex flex-col items-center text-center"><BossMedal boss={raidBoss(w)} /><Name>{Number(w.slice(4, 6))}월 {Number(w.slice(6))}일 주</Name></li>)}
          {list.slice(0, all ? 400 : FEW).map((n) => <li key={n} className="flex flex-col items-center text-center"><Medal n={n} star={stars.has(n)} /><Name>{badgeOf(n).name.replace(' 배지', '')}</Name></li>)}
        </ul>
        {(done > FEW || won.length > 4) && <button type="button" onClick={() => setAll(!all)} className="mt-2 h-12 w-full rounded-full bg-tint font-bold">{all ? '접기' : `배지 ${done + won.length}개 모두 보기`}</button>}
      </section>
    </>
  );
}
