import { useCallback, useEffect, useMemo, useState } from 'react';
import { CHECK_ITEMS } from '../data/checkItems.js';
import { load, save } from '../platform/storage.js';

const KEY = 'ansim-check:today';
export const NET_CHECKS = ['wifi', 'bluetooth'];
const today = () => new Date().toLocaleDateString('sv-SE'); // 기기 현지 날짜 YYYY-MM-DD
const list = (v) => (Array.isArray(v) ? v : []);
const fresh = () => ({ date: today(), net: [], hints: [], lens: false, done: [] });
const read = () => {
  const saved = load(KEY, null);
  // 예전 버전 기록에는 net·hints·lens가 없으므로 빈 값으로 채운다.
  return saved?.date === today()
    ? { date: saved.date, net: list(saved.net), hints: list(saved.hints), lens: saved.lens === true, done: list(saved.done) }
    : fresh();
};
const flip = (arr, id) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

/** 오늘의 3단계 점검 기록. 날짜가 바뀌면 자동으로 새로 시작한다. */
export function useProgress() {
  const [state, setState] = useState(read);

  useEffect(() => save(KEY, state), [state]);
  useEffect(() => {
    const onShow = () => !document.hidden && setState((s) => (s.date === today() ? s : fresh()));
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, []);

  const edit = useCallback((fn) => setState((s) => fn(s.date === today() ? s : fresh())), []);
  const actions = useMemo(
    () => ({
      toggleNet: (id) => edit((s) => ({ ...s, net: flip(s.net, id) })),
      toggleHint: (id) => edit((s) => ({ ...s, hints: flip(s.hints, id) })),
      markLens: () => edit((s) => (s.lens ? s : { ...s, lens: true })),
      toggle: (id) => edit((s) => ({ ...s, done: flip(s.done, id) })),
      finishNet: () => edit((s) => ({ ...s, net: NET_CHECKS })),
      resetAll: () => setState(fresh()),
    }),
    [edit],
  );

  const total = CHECK_ITEMS.length;
  const count = state.done.length;
  const steps = { net: state.net.length === NET_CHECKS.length, lens: state.lens, list: count === total };
  return {
    ...state,
    ...actions,
    count,
    total,
    steps,
    stepsDone: Object.values(steps).filter(Boolean).length,
    // 막대는 진행 중인 단계도 조금씩 반영한다.
    ratio: (state.net.length / NET_CHECKS.length + (state.lens ? 1 : 0) + count / total) / 3,
  };
}
