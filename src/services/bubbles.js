import { useEffect, useState } from 'react';
import { BUBBLE_MS, BUBBLE_SHOW_MS } from '../config.js';

/** 사람마다 가장 최근 한마디나 도착 소식 하나만. 이 폰에서 처음 본 때(seen)부터 잠깐만 보이고 사라진다. 늦게 연 사람도 한 번은 본다 */
export function pickBubbles(recent, seen, at) {
  const latest = {};
  for (const e of recent) if ((e.type === 'msg' || e.type === 'arrive') && at - e.at < BUBBLE_MS && !(latest[e.uid]?.at >= e.at)) latest[e.uid] = e;
  const bubbles = {};
  const next = {};
  let wait = Infinity;
  for (const e of Object.values(latest)) {
    next[e.id] = seen[e.id] ?? at;
    const left = next[e.id] + BUBBLE_SHOW_MS - at;
    if (left > 0) { bubbles[e.uid] = { text: e.type === 'msg' ? e.text : `${e.placeName} 도착!`, at: e.at }; wait = Math.min(wait, left); }
  }
  return { bubbles, seen: next, wait };
}

const KEY = 'kkiri.bubbles';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

/** watching: 지도를 보고 있을 때만 시간을 잰다 */
export function useBubbles(recent, watching) {
  const [bubbles, setBubbles] = useState({});
  useEffect(() => {
    let timer;
    const run = () => {
      clearTimeout(timer);
      if (!watching || document.hidden || !recent.length) return;
      const r = pickBubbles(recent, load(), Date.now());
      try { localStorage.setItem(KEY, JSON.stringify(r.seen)); } catch { /* 기억하지 못해도 된다 */ }
      setBubbles((b) => (JSON.stringify(b) === JSON.stringify(r.bubbles) ? b : r.bubbles));
      if (r.wait < Infinity) timer = setTimeout(run, r.wait + 30);
    };
    run();
    document.addEventListener('visibilitychange', run);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', run); };
  }, [recent, watching]);
  return bubbles;
}
