import { useEffect } from 'react';

/** 웹에서는 화면이 꺼지면 위치가 멈추므로, 원하면 화면을 켜 둔다 */
export function useWakeLock(on) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return undefined;
    let lock = null;
    let ended = false;
    const take = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (ended) lock.release();
      } catch {
        /* 절전 모드 등에서는 거절될 수 있다 */
      }
    };
    take();
    document.addEventListener('visibilitychange', take);
    return () => {
      ended = true;
      document.removeEventListener('visibilitychange', take);
      lock?.release();
    };
  }, [on]);
}
