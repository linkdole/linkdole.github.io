import { useEffect, useState } from 'react';
import { knownAddress, lookUpAddress } from '../services/address.js';

/** 그 자리의 주소. 아직 모르거나 못 찾으면 '' */
export function useAddress(point, on = true) {
  const key = on && point ? `${point.lat.toFixed(4)},${point.lng.toFixed(4)}` : '';
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!key || knownAddress(point) !== undefined) return undefined;
    let live = true;
    // 지나가는 중이면 자리가 계속 바뀌므로 잠깐 머문 뒤에만 묻는다
    const t = setTimeout(() => lookUpAddress(point).then(() => live && redraw((n) => n + 1), () => {}), 700);
    return () => { live = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (key && knownAddress(point)) || '';
}
