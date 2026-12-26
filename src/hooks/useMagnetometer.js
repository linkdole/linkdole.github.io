import { useCallback, useEffect, useRef, useState } from 'react';
import { startMagnetometer } from '../platform/magnetometer.js';
import { alertBuzz } from '../platform/haptics.js';

export const HISTORY = 90;
export const WARN_DELTA = 25; // 기준값과의 차이(µT)
export const DANGER_DELTA = 60;
const TICK_MS = 100;

/**
 * 실제 센서가 있으면 센서 값을, 없으면 demoField()가 주는 체험 값을 쓴다.
 * 기기마다 기본 수치가 달라 절댓값이 아니라 '기준값과의 차이'로 판단한다.
 */
export function useMagnetometer(demoField) {
  const [mode, setMode] = useState('checking'); // checking | sensor | demo
  const [paused, setPaused] = useState(false);
  const [data, setData] = useState({ value: 0, base: null, peak: 0, level: 0, history: [] });
  const raw = useRef(null);
  const recalibrate = useRef(true);
  const smooth = useRef(null);
  const warmup = useRef([]);

  useEffect(() => {
    let stop;
    let gone = false;
    startMagnetometer((v) => {
      raw.current = v;
    })
      .then((fn) => {
        if (gone) return fn();
        stop = fn;
        setMode('sensor');
      })
      .catch(() => !gone && setMode('demo'));
    return () => {
      gone = true;
      stop?.();
    };
  }, []);

  useEffect(() => {
    if (mode === 'checking' || paused) return;
    let lastBuzz = 0;
    let lastLevel = 0;
    const id = setInterval(() => {
      const input = mode === 'demo' ? demoField() : raw.current;
      if (input == null || document.hidden) return;
      smooth.current = smooth.current == null ? input : smooth.current + (input - smooth.current) * 0.35;
      const value = smooth.current;

      // 처음 1초(또는 '기준 다시 잡기' 뒤 1초)의 평균을 기준값으로 삼는다.
      if (recalibrate.current) {
        warmup.current.push(input);
        if (warmup.current.length < 10) {
          setData((d) => ({ ...d, value, base: null, level: 0 }));
          return;
        }
        const base = warmup.current.reduce((a, b) => a + b, 0) / warmup.current.length;
        warmup.current = [];
        recalibrate.current = false;
        setData({ value, base, peak: value, level: 0, history: [value] });
        return;
      }

      setData((d) => {
        const delta = Math.abs(value - d.base);
        // 경계에서 깜빡이지 않도록 내려올 때는 조금 더 내려와야 풀린다.
        const level =
          delta >= DANGER_DELTA - (d.level === 2 ? 8 : 0) ? 2 : delta >= WARN_DELTA - (d.level >= 1 ? 6 : 0) ? 1 : 0;
        return {
          value,
          base: d.base,
          peak: Math.max(d.peak, value),
          level,
          history: [...d.history, value].slice(-HISTORY),
        };
      });
    }, TICK_MS);

    const buzz = setInterval(() => {
      const level = levelRef.current;
      const now = Date.now();
      if (level > 0 && (level > lastLevel || now - lastBuzz > 1500)) {
        alertBuzz(level === 2);
        lastBuzz = now;
      }
      lastLevel = level;
    }, 150);
    return () => {
      clearInterval(id);
      clearInterval(buzz);
    };
  }, [mode, paused, demoField]);

  const levelRef = useRef(0);
  useEffect(() => {
    levelRef.current = data.level;
  }, [data.level]);

  const calibrate = useCallback(() => {
    warmup.current = [];
    recalibrate.current = true;
    setPaused(false);
  }, []);

  return { mode, paused, setPaused, calibrate, ...data };
}
