import { useEffect, useState } from 'react';

/**
 * 저장소 구독을 화면 값으로 바꾼다. subscribe(cb, onError) → 해제 함수.
 * deps 가 바뀌면(그룹 전환 등) 이전 그룹 값이 남지 않도록 바로 initial 로 비운다.
 */
export function useLive(subscribe, initial, deps, onError) {
  const key = JSON.stringify(deps);
  const [box, setBox] = useState({ key, value: initial });
  useEffect(() => {
    const off = subscribe(
      (value) => setBox({ key, value }),
      (e) => onError?.(e),
    );
    return off;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return box.key === key ? box.value : initial;
}

/** 'n분 전' 표시를 갱신하기 위한 현재 시각 */
export function useNow(everyMs = 15_000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}
