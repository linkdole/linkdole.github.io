import { Maximize2, Pause, Play, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { clock } from '../services/time.js';
import { frameAt, replayFrames } from '../services/insights.js';
import { onRoads } from '../services/roadShape.js';
import LeafletMap from './LeafletMap.jsx';
import { Avatar } from './ui.jsx';

const doing = (x) => (x.type === 'stay' ? `${x.place?.name || '머문 곳'}에 있음` : x.type === 'flight' ? '비행기로 이동' : x.car ? '차·버스 이동' : '걷기');

/** 하루 경로 지도 + 재생 막대 */
export default function Replay({ member, places, points, items: raw, focus, title }) {
  // 재생하는 얼굴도 그려진 길을 따라가게, 차로 간 구간을 도로에 맞춘다. 재생하는 동안에는 바꾸지 않는다
  const pos = useRef(0);
  const [made, setMade] = useState(null);
  const day = raw[0]?.from;
  useEffect(() => {
    let live = true;
    Promise.all(raw.map(async (x) => (x.type === 'move' && x.car ? { ...x, points: await onRoads(x.points) } : x))).then((l) => live && pos.current === 0 && setMade({ day, count: raw.length, l })).catch(() => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, raw.length]);
  const items = made && made.day === day && made.count === raw.length ? made.l : raw;
  const film = useMemo(() => replayFrames(items), [items]);
  const [at, setAt] = useState(null); // 재생 위치(초). null 이면 재생 전
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return undefined;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      pos.current = Math.min(film.length, pos.current + (now - last) / 1000);
      last = now;
      setAt(pos.current);
      if (pos.current >= film.length) setPlaying(false);
    }, 50);
    return () => clearInterval(timer);
  }, [playing, film]);
  const toggle = () => {
    if (!playing && pos.current >= film.length) pos.current = 0;
    setPlaying(!playing);
  };
  const seek = (v) => { pos.current = v; setAt(v); setPlaying(false); };
  const frame = at === null ? null : frameAt(film, at);
  const ready = film.frames.length > 1;
  // 크게 보기: 화면 전체로. 안드로이드의 뒤로 가기로도 닫힌다
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (!full) return undefined;
    const shut = () => setFull(false);
    const key = (e) => e.key === 'Escape' && shut();
    window.addEventListener('keydown', key);
    window.addEventListener('popstate', shut);
    history.pushState({ map: 1 }, '');
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('popstate', shut); if (history.state?.map) history.back(); };
  }, [full]);
  const bar = ready && (
    <div className={`flex items-center gap-3 bg-deep px-3 py-2.5 text-white ${full ? 'pb-[calc(12px+env(safe-area-inset-bottom))]' : ''}`}>
      <button type="button" onClick={toggle} aria-label={playing ? '멈추기' : '하루 경로 재생'} className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-ink">
        {playing ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" className="ml-0.5" />}
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2 text-sm font-bold">
          <span className="truncate">{frame ? doing(frame.item) : '하루 경로 재생'}</span>
          <span className="shrink-0">{frame ? `${clock(frame.t)}${frame.v >= 2 && frame.item.type === 'move' ? ` · ${frame.v}km/h` : ''}` : `${clock(film.frames[0].t)}부터`}</span>
        </div>
        <input type="range" aria-label="재생 위치" className="replay-bar w-full" min={0} max={film.length} step={0.05} value={at ?? 0} onChange={(e) => seek(Number(e.target.value))} />
      </div>
    </div>
  );
  const map = (
    <LeafletMap key={full ? 'full' : 'small'} members={[member]} places={places} track={{ points, color: member.color, items }} focus={focus} compact onTap={full ? undefined : () => setFull(true)}
      runner={frame && { member, lat: frame.lat, lng: frame.lng, v: frame.v, plane: frame.item.type === 'flight' }} />
  );
  if (full) return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${member.nickname}, ${title}`} className="fixed inset-0 z-[1900] mx-auto flex max-w-lg flex-col bg-paper">
      <div className="isolate relative min-h-0 flex-1">
        {map}
        <div className="pointer-events-none absolute inset-x-3 top-[calc(12px+env(safe-area-inset-top))] z-[1000] flex items-center justify-between gap-2">
          <span className="flex h-[52px] min-w-0 items-center gap-2 rounded-full bg-card pr-5 pl-1.5 font-bold shadow-lg shadow-deep/25"><Avatar member={member} size={40} /><span className="min-w-0"><span className="block truncate leading-5">{member.nickname}</span><span className="block truncate text-[13px] leading-4 font-semibold text-muted">{title}</span></span></span>
          <button type="button" onClick={() => setFull(false)} className="pointer-events-auto flex h-[52px] shrink-0 items-center gap-1.5 rounded-full bg-deep pr-5 pl-4 font-bold text-white shadow-lg shadow-deep/25"><X size={21} />닫기</button>
        </div>
      </div>
      {bar}
    </div>, document.body);
  return (
    <div className="isolate mt-2 overflow-hidden rounded-card bg-card">
      <div className="relative h-[46dvh] min-h-64">
        {map}
        <button type="button" onClick={() => setFull(true)} className="absolute bottom-2.5 left-2.5 z-[1000] flex h-12 items-center gap-2 rounded-full bg-card px-4 font-bold shadow-lg shadow-deep/25"><Maximize2 size={19} />크게 보기</button>
      </div>
      {bar}
    </div>
  );
}
