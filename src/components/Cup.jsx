import { ArrowUp, Gift } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { startCompass, turn } from '../services/compass.js';
import { bearing } from '../services/geo.js';
import { distanceLabel } from '../services/time.js';
import { cupKind, cupsAround, cupWinner, GIFTS, giftsDue, GOAL, nextGift, PRIZE } from '../services/cups.js';
import { DialFace } from './AwayDial.jsx';
import Party from './Party.jsx';
import { Avatar, Button, Sheet } from './ui.jsx';

const Art = ({ k, className }) => <img src={cupKind(k).art} alt="" className={className} />;
const nearest = (me, got, now) => me && cupsAround(me, now).find((x) => !got.includes(x.key));
/**
 * 지도 왼쪽 위의 컵과 작은 나침반. 바늘이 가장 가까운 컵 쪽을 가리키고, 누르면 프리퀀시가 열린다. 잡을 컵이 없으면 모은 칸을 보여 준다.
 * 방향 센서가 켜지면 폰을 돌리는 대로 돈다. 아이폰은 사람이 눌러야 센서를 내주므로 컵을 누를 때 함께 켠다. 켜기 전 바늘은 지도와 같은 방향이다
 */
export function CupChip({ me, cup, hunt, ride, now, tone, onOpen }) {
  const c = hunt && cup.mine.rest ? nearest(me, cup.mine.got, now) : null;
  const on = Boolean(c);
  const live = useRef({});
  live.current = { me, ride, to: c ? bearing(me, c) : 0 };
  const [dial, needle] = [useRef(null), useRef(null)];
  const run = useRef({});
  const start = useCallback(async () => {
    const r = run.current;
    if (r.stop || r.busy) return;
    r.busy = true;
    const s = await startCompass((h) => { r.want = h; }, live.current.me);
    r.busy = false;
    if (r.gone) s.stop?.(); else if (s.state === 'ok') r.stop = s.stop;
  }, []);
  useEffect(() => {
    if (!on) return undefined;
    const r = run.current;
    r.gone = false;
    start();
    const t = setInterval(() => {
      // 센서가 없거나 차 안이면(쇠 때문에 나침반이 틀어진다) 지도가 돈 만큼만 따라 돈다
      const want = !live.current.ride && r.stop && r.want != null ? r.want : parseFloat(document.querySelector('.spinning')?.style.getPropertyValue('--spin')) || 0;
      r.now = r.now == null ? want : r.now + turn(r.now, want) * 0.35;
      dial.current?.setAttribute('transform', `rotate(${(-r.now).toFixed(1)})`);
      needle.current?.setAttribute('transform', `rotate(${(live.current.to - r.now).toFixed(1)})`);
    }, 50);
    return () => { clearInterval(t); r.gone = true; r.stop?.(); r.stop = null; r.want = null; };
  }, [on, start]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button type="button" onClick={() => { if (on) start(); onOpen(); }} aria-label={`커피컵 프리퀀시, ${cup.mine.n}칸${c ? `. 가장 가까운 컵까지 ${distanceLabel(c.m)}` : ''}`} className="pointer-events-auto flex items-center gap-1 pl-1 active:scale-95">
      <span className="flex w-[60px] flex-col items-center">
        <Art k={c?.cup || 1} className="cup-pin relative z-10 h-[50px]" />
        {c && (
          <span className="away-dial cup-dial mt-1 block size-[60px] rounded-full"><DialFace ring={dial} needle={needle} color="#d9691f" /></span>
        )}
      </span>
      <span className={`town pr-2 ${tone}`} style={{ fontSize: 24, lineHeight: '32px', WebkitTextStrokeWidth: 5 }}>{c ? distanceLabel(c.m) : `${cup.mine.n}칸`}</span>
    </button>
  );
}
const say = (n) => { const next = nextGift(n); return next ? next[0] === GOAL ? `${GOAL - n}칸 더 모으면 프리퀀시 완성` : `${next[0] - n}칸 더 모으면 ${next[1]}!` : '17칸을 다 채웠습니다'; };

const Pal = ({ id, className }) => <img src={`./cup/${id}.webp`} alt="" className={`pointer-events-none absolute z-10 ${className}`} />;
const Mug = () => <svg viewBox="0 0 24 20" className="absolute right-2.5 bottom-2 w-[17px] opacity-45" aria-hidden="true"><path d="M2 3h15v9a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5z" fill="#c9935f" /><path d="M17 5.5h1.5a3.3 3.3 0 0 1 0 6.6H17" fill="none" stroke="#c9935f" strokeWidth="2.2" /></svg>;
function Cell({ i, k }) {
  const big = i < 12;
  return <li className={`cup-cell relative grid place-items-center rounded-[18px] font-number ${big ? 'h-[86px] text-[24px]' : 'h-[66px] text-[22px]'} ${k ? 'on' : 'text-[#98562d]'}`}>{k ? <Art k={k} className={big ? 'h-[72px]' : 'h-[54px]'} /> : <>{i + 1}<Mug /></>}<span className="sr-only">{k ? `${i + 1}칸, ${cupKind(k).name}` : '칸 비어 있음'}</span></li>;
}
function Prize({ at, name, n, gave }) {
  return <li className={`cup-prize flex h-[86px] flex-col items-center justify-center rounded-[18px] text-center text-[14px] leading-[17px] font-bold text-white ${n >= at ? 'won' : ''}`}><img src={at === 12 ? './cup/juice.webp' : cupKind(at === 6 ? 2 : 1).art} alt="" className="mb-1 h-[36px]" />{name}<span>{gave ? '받음' : n >= at ? '받을 차례' : `${at - n}칸 남음`}</span></li>;
}
const Voucher = () => <svg viewBox="0 0 60 40" className="w-[54px] shrink-0 max-[379px]:hidden" aria-hidden="true"><rect x="1" y="1" width="58" height="38" rx="6" fill="#6b4a86" /><rect x="4.5" y="4.5" width="51" height="31" rx="3.5" fill="none" stroke="#ffd28a" strokeWidth="1.2" /><path d="M15 1h5v38h-5z" fill="#f2b85c" /><path d="M17.5 14c-3-7-11-6-9-1 1 3 6 3 9 1zm0 0c3-7 11-6 9-1-1 3-6 3-9 1zm0 0-5 8m5-8 5 8" fill="#ffd28a" stroke="#d99434" strokeWidth="1.2" strokeLinejoin="round" /><text x="41" y="26" textAnchor="middle" fontSize="14" fontWeight="800" fill="#ffd28a">5만</text></svg>;

/** 모음판 내용. 한 줄에 세 칸이라 줄을 채울 때마다 선물이 있다 */
function Board({ cup, uid, onGive }) {
  const { mine, rank, event, owner } = cup;
  const [n, best, due] = [mine.n, cupWinner(rank), giftsDue(rank, event)];
  const wait = due.filter((g) => !g.gave);
  return (
    <>
      <div className="relative flex min-h-[48px] items-center pr-[70px]">
        <p className="text-[16px] leading-6 font-bold"><span className="font-number text-[28px] font-normal text-accent-deep">{n}</span>칸 / {GOAL}칸 <span className="ml-1 inline-block text-[15px]">{say(n)}</span></p>
        <Pal id="cat" className="right-[12px] bottom-0 h-[46px]" />
      </div>
      <div className="relative">
      <Pal id="dad" className="top-[152px] -left-3.5 h-[90px]" />
      <Pal id="mom" className="top-[175px] -right-3.5 h-[74px]" />
      <Pal id="son" className="top-[335px] -left-3.5 h-[80px]" />
      <Pal id="girl" className="right-[45px] -bottom-2 h-[50px]" />
      <ol className="grid grid-cols-[1fr_1fr_1fr_92px] gap-[7px]">
        {GIFTS.map(([at, name], row) => [0, 1, 2].map((c) => <Cell key={row * 3 + c} i={row * 3 + c} k={mine.cells[row * 3 + c]} />).concat(<Prize key={`g${at}`} {...{ at, name, n }} gave={event.gave[uid]?.includes?.(at)} />))}
      </ol>
      <ol className="mt-[7px] grid grid-cols-5 gap-[7px]">{[12, 13, 14, 15, 16].map((i) => <Cell key={i} i={i} k={mine.cells[i]} />)}</ol>
      </div>
      <p className="cup-bar mt-2 flex min-h-[62px] items-center justify-between gap-2 rounded-[18px] px-4 py-2 text-[15px] leading-5 font-bold text-white">{best ? <><span className="flex items-center gap-2"><Avatar member={best.m} size={34} />{best.m.nickname}, 가장 먼저 완성!</span></> : <span>가장 먼저 {GOAL}칸을<br />채운 한 사람</span>}<span className="flex shrink-0 items-center gap-2 font-number text-[23px] font-normal text-[#ffd28a]">{PRIZE}<Voucher /></span></p>
      {n < GOAL && <p className="mt-2 text-[14px] leading-5 font-semibold">{mine.rest ? '동네를 걸으면 컵이 나옵니다. 하루에 두 칸까지 모읍니다.' : '오늘 몫은 다 모았습니다. 내일 또 나옵니다.'}<img src="./cup/shoe.webp" alt="" className="ml-1 inline-block h-[19px] align-[-3px]" /></p>}
      <ol className="mt-3 space-y-2">
        {rank.map((r) => <li key={r.m.id} className="flex items-center gap-2.5 text-[15px] font-bold"><Avatar member={r.m} size={36} /><span className="w-[72px] truncate">{r.m.nickname}</span><span className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/70"><span className="block h-full rounded-full bg-accent" style={{ width: `${(r.n / GOAL) * 100}%` }} /></span><span className="w-11 text-right"><span className="font-number text-[19px] font-normal">{r.n}</span>칸</span></li>)}
      </ol>
      {uid === owner && wait.length > 0 && (
        <section className="mt-4 rounded-[18px] bg-white/75 p-3">
          <h4 className="flex items-center gap-1.5 text-[16px] font-extrabold"><Gift size={19} aria-hidden="true" />줄 선물</h4>
          <ul>{wait.map((g) => <li key={g.m.id + g.at} className="flex min-h-[52px] items-center gap-2 text-[15px] font-bold"><Avatar member={g.m} size={32} /><span className="min-w-0 flex-1">{g.m.nickname}, {g.name}</span><button type="button" onClick={() => onGive(g.m.id, g.at)} className="min-h-11 rounded-full bg-deep px-4 text-white">줬어요</button></li>)}</ul>
        </section>
      )}
    </>
  );
}
export function CupBoard({ cup, uid, me, now, onGive, onFind, onClose }) {
  const c = onFind && cup.mine.rest && nearest(me, cup.mine.got, now);
  return (
    <Sheet title="커피컵 프리퀀시" icon="./cup/link.webp" onClose={onClose} tall>
      <div className="cup-warm -mx-1 overflow-hidden rounded-sheet p-3.5 text-[#3a2117]">
        {c && <button type="button" onClick={() => onFind(c)} className="mb-3 cup-find flex h-[58px] w-full items-center justify-center gap-2 rounded-[18px] text-[18px] font-bold text-white"><img src="./cup/pin.webp" alt="" className="h-[32px]" />지도에서 컵 보기, {distanceLabel(c.m)}</button>}
        <Board {...{ cup, uid, onGive }} />
        <h4 className="mt-4 text-[17px] font-extrabold">이렇게 모아요</h4>
        <div className="mt-2 grid grid-cols-2 gap-2">{[1, 2].map((k) => <p key={k} className="flex items-center gap-2.5 rounded-[16px] bg-white/70 p-2.5 text-[15px] leading-5 font-bold"><Art k={k} className="h-[54px]" /><span>{cupKind(k).name}<br />{k}칸{k === 2 && ', 귀해요'}</span></p>)}</div>
        <p className="mt-2 text-[15px] leading-[22px] font-semibold">걸어서 컵 80m 안까지 가서 세 번 누르면 잡힙니다. 차에서는 안 잡힙니다. 컵 자리는 날마다 바뀝니다.</p>
      </div>
      <button type="button" onClick={(e) => e.currentTarget.closest('[role=dialog]').scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })} className="mx-auto mt-3 flex h-[46px] items-center gap-1.5 rounded-full bg-deep px-5 font-bold text-white"><ArrowUp size={19} aria-hidden="true" />맨 위로</button>
    </Sheet>
  );
}
/** '다 같이' 창 맨 위의 줄인 모음판 */
export function CupCard({ cup, uid, onGive }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="cup-warm mb-3 overflow-hidden rounded-sheet p-3.5 text-[#3a2117]">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[64px] w-full items-center gap-3 text-left">
        <Art k={1} className="h-[62px]" />
        <span className="min-w-0 flex-1"><span className="block text-[21px] leading-7 font-extrabold">커피컵을 잡아라</span><span className="block text-[15px] leading-5 font-semibold">{cup.mine.n}칸 모음. {say(cup.mine.n)}</span></span>
        <span className="shrink-0 rounded-full bg-accent-deep px-4 py-2.5 text-[15px] font-bold text-white">{open ? '접기' : '프리퀀시'}</span>
      </button>
      {open && <div className="mt-3"><Board {...{ cup, uid, onGive }} /></div>}
    </section>
  );
}

/** 잡은 순간 */
export function CupGot({ got, onBoard, onClose }) {
  const gift = GIFTS.find(([at]) => got.n >= at && got.n - got.k < at);
  return (
    <div role="dialog" aria-modal="true" aria-label={`${cupKind(got.k).name}, 잡았습니다`} onClick={onClose} className="cup-got fixed inset-0 z-[3000] grid place-items-center overflow-y-auto p-5 text-center text-white">
      <div className="w-full max-w-[320px]">
        <p className="font-number text-[44px] leading-[52px]">잡았다!</p>
        <Art k={got.k} className="cup-pop mx-auto my-4 h-[min(300px,40vh)]" />
        <p className="text-[23px] leading-[30px] font-extrabold">{cupKind(got.k).name}, {got.k}칸</p>
        <p className="mt-1 text-[16px] leading-6 font-semibold">{got.n === GOAL ? '17칸, 프리퀀시 완성!' : gift ? `${gift[0]}칸을 채웠습니다. ${gift[1]}!` : `프리퀀시 ${got.n}칸. ${say(got.n)}`}</p>
        {!got.rest && got.n < GOAL && <p className="text-[15px] leading-6 font-semibold">오늘 몫은 다 모았습니다. 내일 또 나옵니다</p>}
        <button type="button" onClick={(e) => { e.stopPropagation(); onBoard(); }} className="mt-5 h-14 w-full rounded-[16px] bg-white text-[18px] font-bold text-accent-deep">프리퀀시 보기</button>
        <button type="button" onClick={onClose} className="mt-1 min-h-12 w-full text-[16px] font-bold">지도로</button>
      </div>
    </div>
  );
}

const once = (key) => { try { if (localStorage.getItem(key)) return false; localStorage.setItem(key, '1'); return true; } catch { return false; } };
/** 시작을 알리는 창(폰마다 한 번)과, 가족이 선물 칸을 채웠을 때의 축하 */
export function CupNews({ gid, cup, uid, quiet }) {
  const [show, setShow] = useState(null);
  const due = giftsDue(cup.rank, cup.event);
  const key = due.map((g) => g.m.id + g.at).join();
  useEffect(() => {
    if (quiet || show || document.querySelector('.wish-open, [aria-modal=true]')) return;
    if (once(`kkiri.cup.${gid}.${cup.event.at}`)) { setShow({ start: true }); return; }
    // 내가 채운 것은 잡은 순간에 이미 보았다. 이미 준 선물도 지나간 일이다
    const g = due.find((x) => (x.m.id !== uid || x.at === GOAL) && !x.gave && once(`kkiri.cup.${gid}.${cup.event.at}.${x.m.id}.${x.at}`));
    if (g) setShow(g);
  }, [quiet, show, gid, cup.event.at, key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!show?.m) return undefined;
    const t = setTimeout(() => setShow(null), 5700);
    return () => clearTimeout(t);
  }, [show]);
  if (!show) return null;
  if (show.m) return <Party who={show.m} word={show.at === GOAL ? '1등 완성!' : `${show.at}칸 완성!`} text={`${show.m.nickname}, ${show.name}`} bits={['🎉', '☕', '⭐']} />;
  return (
    <div role="dialog" aria-modal="true" aria-label="커피컵을 잡아라 이벤트" className="fixed inset-0 z-[2900] grid place-items-center overflow-y-auto bg-deep/60 p-5">
      <div className="cup-warm yang-pop w-full max-w-[350px] rounded-[34px] px-5 pt-6 pb-5 text-center text-[#3a2117]">
        <p className="text-[16px] font-bold">우리 가족 프리퀀시</p>
        <h2 className="font-number text-[42px] leading-[52px]">커피컵을 잡아라</h2>
        <p className="mt-1 text-[16px] leading-6 font-semibold">동네를 걸으면 컵이 나옵니다</p>
        <div className="mt-3 flex justify-center gap-6 text-[15px] leading-5 font-bold">
          {[1, 2].map((k) => <div key={k}><Art k={k} className="mx-auto mb-1.5 h-[124px]" />{cupKind(k).name}<br /><span className={`mt-1.5 inline-block rounded-full px-3 py-0.5 ${k === 2 ? 'bg-accent-deep text-white' : 'bg-white'}`}>{k}칸</span></div>)}
        </div>
        <dl className="mt-4 rounded-[18px] bg-white/70 px-3.5 py-3 text-[15px] leading-[26px] font-semibold *:flex *:justify-between">
          <div><dt>3칸, 6칸, 9칸</dt><dd className="font-extrabold">커피 한 잔씩</dd></div>
          <div><dt>12칸</dt><dd className="font-extrabold">랜덤 음료</dd></div>
          <div><dt>가장 먼저 17칸</dt><dd className="font-extrabold text-accent-deep">{PRIZE}</dd></div>
        </dl>
        <p className="mt-2.5 text-[14px] leading-5 font-semibold">하루에 두 칸까지 모읍니다.<br />프리퀀시는 &lsquo;다 같이&rsquo;에 있습니다.</p>
        <Button className="mt-3.5 h-14 w-full text-[18px]" onClick={() => setShow(null)}>잡으러 가기</Button>
      </div>
    </div>
  );
}
