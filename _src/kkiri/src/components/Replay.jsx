import { Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { clock } from '../services/time.js';
import { frameAt, replayFrames } from '../services/insights.js';
import { onRoads } from '../services/roadShape.js';
import LeafletMap from './LeafletMap.jsx';

const doing = (x) => (x.type === 'stay' ? `${x.place?.name || '머문 곳'}에 있음` : x.type === 'flight' ? '비행기로 이동' : x.car ? '차·버스 이동' : '걷기');

/** 하루 경로 지도 + 재생 막대 */
export default function Replay({ member, places, points, items: raw, focus }) {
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
  return (
    <div className="isolate mt-2 overflow-hidden rounded-card bg-card">
      <div className={frame ? 'h-80' : 'h-60'}>
        <LeafletMap members={[member]} places={places} track={{ points, color: member.color, items }} focus={focus} compact
          runner={frame && { member, lat: frame.lat, lng: frame.lng, v: frame.v, plane: frame.item.type === 'flight' }} />
      </div>
      {ready && (
        <div className="flex items-center gap-3 bg-deep px-3 py-2.5 text-white">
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
      )}
    </div>
  );
}
