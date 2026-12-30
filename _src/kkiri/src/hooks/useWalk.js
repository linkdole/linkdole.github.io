import { useEffect, useRef, useState } from 'react';
import { newStamps } from '../services/badges.js';
import { readWalk } from '../services/walk.js';

const EVERY = 10 * 60_000;
/** 걸음을 세고, 새로 채운 배지를 알려 준다(onStamp). 앱을 보고 있을 때만 */
export function useWalk(store, gid, me, onStamp) {
  const [walk, setWalk] = useState(null);
  const id = me?.id;
  const mine = useRef(null);
  mine.current = me;
  useEffect(() => {
    if (!id) return undefined;
    let live = true;
    const look = () => {
      if (document.hidden) return;
      readWalk(store, gid, mine.current).then((v) => {
        if (!live) return;
        setWalk(v);
        const key = `kkiri.stamp.${gid}`;
        let seen = null;
        try { seen = JSON.parse(localStorage.getItem(key)); } catch { /* 처음 */ }
        const r = newStamps(seen, v);
        try { localStorage.setItem(key, JSON.stringify(r.seen)); } catch { return; /* 적어 두지 못하면 같은 도장이 되풀이된다 */ }
        if (r.fresh.length) onStamp(r.fresh);
      }).catch(() => {});
    };
    const t = setTimeout(look, 6000);
    const every = setInterval(look, EVERY);
    document.addEventListener('visibilitychange', look);
    return () => { live = false; clearTimeout(t); clearInterval(every); document.removeEventListener('visibilitychange', look); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, gid, id]);
  return walk;
}
