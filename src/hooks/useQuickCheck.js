import { useCallback, useEffect, useState } from 'react';
import { t } from '../i18n.js';

export const QUICK_STEPS = [
  { tab: 'net', name: t('Wi-Fi 확인'), sec: 40 },
  { tab: 'lens', name: t('렌즈 찾기'), sec: 60 },
  { tab: 'list', name: t('점검표'), sec: 80 },
];
const TOTAL = QUICK_STEPS.reduce((a, s) => a + s.sec, 0);

/** 3분 빠른 점검. 시간은 안내일 뿐이라 단계는 사용자가 직접 넘긴다. */
export function useQuickCheck(goTab) {
  const [run, setRun] = useState(null); // { step, endsAt }
  const [left, setLeft] = useState(TOTAL);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!run) return;
    const tick = () => setLeft(Math.max(0, Math.round((run.endsAt - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [run]);

  const start = useCallback(() => {
    setFinished(false);
    setLeft(TOTAL);
    setRun({ step: 0, endsAt: Date.now() + TOTAL * 1000 });
    goTab(QUICK_STEPS[0].tab);
  }, [goTab]);

  const next = useCallback(() => {
    if (run.step + 1 < QUICK_STEPS.length) {
      setRun({ ...run, step: run.step + 1 });
      goTab(QUICK_STEPS[run.step + 1].tab);
    } else {
      setRun(null);
      setFinished(true);
    }
  }, [run, goTab]);

  const cancel = useCallback(() => setRun(null), []);
  const close = useCallback(() => setFinished(false), []);
  return { run, left, finished, start, next, cancel, close };
}
