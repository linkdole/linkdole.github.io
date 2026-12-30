import { useEffect, useState } from 'react';
import { playMark, playNews } from '../services/news.js';

const SHOW = 5000;
/** '다 같이' 단추가 늘어나며 보여 줄 소식 한 줄. 지도를 보고 있을 때만 하나씩 */
export function usePlayNews(gid, members, uid, now) {
  const [queue, setQueue] = useState([]);
  const marks = JSON.stringify(Object.fromEntries(members.map((m) => [m.id, playMark(m, now)])));
  useEffect(() => {
    if (!members.length) return;
    const key = `kkiri.play.${gid}`;
    let old = {};
    try { old = JSON.parse(localStorage.getItem(key)) || {}; } catch { /* 처음부터 */ }
    const fresh = playNews(old, members, uid, now);
    try { localStorage.setItem(key, marks); } catch { return; /* 적어 두지 못하면 같은 소식이 되풀이되므로 알리지 않는다 */ }
    if (fresh.length) setQueue((q) => [...q, ...fresh].slice(-3));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gid, marks]);
  useEffect(() => {
    if (!queue.length) return undefined;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), SHOW);
    return () => clearTimeout(t);
  }, [queue]);
  return queue[0] || '';
}
