import { useEffect, useState } from 'react';
import { hasNewVersion } from '../platform/update.js';

/** 앱으로 돌아올 때 새 버전을 확인하고, 점검 중이 아닐 때(idle)만 새로 연다. 점검 기록은 저장돼 있어 그대로 남는다. */
export function useAutoUpdate(idle) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const onShow = async () => {
      if (!document.hidden && (await hasNewVersion())) setReady(true);
    };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, []);
  useEffect(() => {
    if (ready && idle) location.reload();
  }, [ready, idle]);
}
