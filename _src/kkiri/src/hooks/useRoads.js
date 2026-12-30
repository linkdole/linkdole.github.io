import { useEffect, useRef, useState } from 'react';
import { onRoads } from '../services/roadShape.js';

/** 이동 경로를 도로 모양에 맞춘 것. 맞추기 전에는 곧은 선. 오늘 경로는 점이 다섯 개 늘 때마다 다시 맞추고, 그사이 새 점은 끝에 잇는다 */
export function useRoads(points) {
  const [made, setMade] = useState(null); // { first, count, shaped }
  const first = points[0]?.t;
  const step = Math.floor(points.length / 5);
  const now = useRef(points);
  now.current = points;
  useEffect(() => {
    let live = true;
    const list = now.current;
    if (list.length > 1) onRoads(list).then((shaped) => live && setMade({ first: list[0].t, last: list.at(-1).t, shaped })).catch(() => {});
    return () => { live = false; };
  }, [first, step]);
  if (!made || made.first !== first || points.length < 2) return points;
  const rest = points.filter((p) => p.t > made.last);
  return rest.length ? [...made.shaped, ...rest] : made.shaped;
}
