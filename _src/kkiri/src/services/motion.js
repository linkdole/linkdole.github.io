import { STILL_BELOW_KMH, VEHICLE_FROM_KMH } from '../config.js';
import { distanceM } from './geo.js';

export const STATUS = {
  still: { label: '정지' },
  walk: { label: '걷기' },
  vehicle: { label: '버스·차량 이동 중' },
};

export function statusFromSpeed(kmh) {
  if (kmh >= VEHICLE_FROM_KMH) return 'vehicle';
  if (kmh >= STILL_BELOW_KMH) return 'walk';
  return 'still';
}

/**
 * GPS 값을 받아 속도(km/h)와 이동 상태를 계산한다.
 * 기기가 속도를 주면 그대로 쓰고, 안 주면(실내·일부 브라우저) 이동 거리로 계산한다.
 * 한 번 튄 값에 상태가 바뀌지 않도록 최근 3개의 가운데 값을 쓴다.
 * init: 앞서 save() 로 저장해 둔 값 (네이티브가 앱을 껐다 켠 뒤 이어서 계산할 때)
 */
export function createMotion(init) {
  let prev = init?.prev || null;
  let recent = init?.recent || [];

  return {
    update(fix) {
      let kmh = null;
      if (Number.isFinite(fix.speed) && fix.speed >= 0) {
        kmh = fix.speed * 3.6;
      } else if (prev) {
        const dt = (fix.time - prev.time) / 1000;
        if (dt >= 1) {
          const d = distanceM(prev, fix);
          const noise = Math.max(prev.accuracy || 0, fix.accuracy || 0) / 2;
          kmh = d <= noise ? 0 : (d / dt) * 3.6;
        }
      }
      if (kmh === null) kmh = recent.length ? recent[recent.length - 1] : 0;
      if (kmh > 400) return null; // GPS 가 튄 값은 버린다
      prev = fix;
      recent = [...recent, kmh].slice(-3);
      const mid = [...recent].sort((a, b) => a - b)[Math.floor((recent.length - 1) / 2)];
      const speedKmh = Math.round(mid * 10) / 10;
      return { speedKmh, status: statusFromSpeed(speedKmh) };
    },
    save: () => ({ prev, recent }),
    /** 새 GPS 값이 한동안 없으면 멈춘 것으로 본다 */
    settle() {
      recent = [0];
      return { speedKmh: 0, status: 'still' };
    },
  };
}
