import { Bike, Car, PersonStanding } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { startCompass, turn } from '../services/compass.js';
import { bearing } from '../services/geo.js';
import { distanceLabel } from '../services/time.js';
import { Avatar } from './ui.jsx';

const TICKS = Array.from({ length: 12 }, (_, i) => i);
const mins = (n) => (n < 60 ? `${n}분` : `${Math.floor(n / 60)}시간${n % 60 ? ` ${n % 60}분` : ''}`);

/** 눈금판과 물방울 바늘. 사람 창과 지도 위 컵 나침반이 함께 쓴다 */
export function DialFace({ ring, needle, color }) {
  return (
    <svg viewBox="-50 -50 100 100" className="size-full" aria-hidden="true">
      <g ref={ring}>
        {TICKS.map((i) => <line key={i} x1="0" x2="0" y1={i % 3 ? -41 : -43} y2={i % 3 ? -36 : -33} transform={`rotate(${i * 30})`} stroke={i === 0 ? '#c0392b' : i % 3 ? '#bdb6c1' : '#2b2331'} strokeWidth="4" strokeLinecap="round" />)}
      </g>
      <g ref={needle}>
        <path className="away-needle" d="M0-23C9-16 17-1 16 9 15 17 7 16 0 10-7 16-15 17-16 9-17-1-9-16 0-23Z" fill={color} />
      </g>
    </svg>
  );
}

/**
 * 나와의 거리 + 나침반. 폰을 돌리면 눈금판이 북쪽을 지키고, 바늘은 늘 그 사람 쪽을 가리킨다 (대표님 시안).
 * 아이폰은 사람이 눌러야 방향 센서를 내주므로, 안 되면 '눌러서 켜기'를 보여 준다. 켜기 전 바늘은 지도와 같은 방향(위가 북쪽)이다.
 */
export default function AwayDial({ me, self, member, loc, away, eta, toast }) {
  const [on, setOn] = useState(false);
  const live = useRef({});
  live.current = { me, to: bearing(me, loc) };
  const ring = useRef(null);
  const needle = useRef(null);
  const run = useRef({ want: 0, now: 0, stop: null, raf: 0 });
  const paint = useCallback(() => {
    const { now } = run.current;
    ring.current?.setAttribute('transform', `rotate(${(-now).toFixed(1)})`);
    needle.current?.setAttribute('transform', `rotate(${(live.current.to - now).toFixed(1)})`);
  }, []);
  useEffect(paint);
  const start = useCallback(async (loud) => {
    const r = run.current;
    if (r.stop || r.busy) return;
    r.busy = true;
    const s = await startCompass((h) => { r.want = h; }, live.current.me);
    r.busy = false;
    if (r.gone) { s.stop(); return; }
    if (s.state !== 'ok') { if (loud) toast(s.state === 'denied' ? '폰이 돌아가는 방향을 읽으려면 동작 및 방향 접근을 허용해 주세요' : '이 기기에는 나침반이 없습니다'); return; }
    r.stop = s.stop;
    r.now = r.want;
    setOn(true);
    let at = 0;
    const tick = (t) => {
      r.raf = requestAnimationFrame(tick);
      const d = turn(r.now, r.want);
      if (t - at < 30 || Math.abs(d) < 0.4) return;
      at = t;
      r.now += d * 0.2;
      paint();
    };
    r.raf = requestAnimationFrame(tick);
  }, [paint, toast]);
  useEffect(() => {
    const r = run.current;
    r.gone = false;
    start(false); // 이미 허락한 폰은 바로 돈다
    return () => { r.gone = true; cancelAnimationFrame(r.raf); r.stop?.(); r.stop = null; };
  }, [start]);
  const ways = eta ? [[PersonStanding, eta.walk, '걸어서'], [Bike, eta.bike, '자전거로'], [Car, eta.car, '차로']].filter(([, n]) => n <= 180) : [];
  return (
    <button type="button" onClick={() => start(true)} aria-label={`나와의 거리 ${distanceLabel(away)}${on ? '' : '. 누르면 방향을 켭니다'}`} className="away mt-2 flex h-[92px] w-full items-center gap-2 rounded-full pr-2 pl-6 text-left">
      <span className="min-w-0 flex-1">
        <span className="block truncate font-number text-[30px] leading-9">{distanceLabel(away)}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[14px] leading-5 font-semibold whitespace-nowrap text-muted"><Avatar member={self} size={20} />나와의 거리</span>
      </span>
      {ways.length > 0 && <span className="flex shrink-0 flex-col gap-0.5 text-[13px] leading-[18px] font-bold">{ways.map(([Icon, n, how]) => <span key={how} aria-label={`${how} 약 ${n}분`} className="flex items-center gap-1 whitespace-nowrap"><Icon size={15} className="text-muted" />{mins(n)}</span>)}</span>}
      <span className="away-dial relative grid size-[78px] shrink-0 place-items-center rounded-full">
        <DialFace ring={ring} needle={needle} color={member.color} />
        {!on && <span className="absolute -bottom-1 rounded-full bg-ink px-2 text-[11px] leading-[18px] font-bold whitespace-nowrap text-white">눌러서 켜기</span>}
      </span>
    </button>
  );
}
