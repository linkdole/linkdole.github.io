/**
 * 위치 추적 서비스. 앱의 나머지 코드는 이 파일의 start / stop / getCurrent 만 쓴다.
 *
 * 웹         → navigator.geolocation.watchPosition
 * Capacitor  → @capacitor-community/background-geolocation (화면이 꺼져도 동작)
 *
 * 네이티브 앱으로 감싸면 아래 pickProvider() 가 자동으로 capacitorProvider 를 고른다.
 * 다른 플러그인을 쓰고 싶으면 같은 모양의 provider 를 만들어 setProvider() 로 넣으면 된다.
 *
 * 모든 provider 는 같은 모양의 위치 값(fix)을 돌려준다:
 *   { lat, lng, accuracy(m), speed(m/s 또는 null), heading, time(ms) }
 * 오류는 { code: 'denied' | 'unavailable' | 'unsupported', message }
 */
import { Capacitor, registerPlugin } from '@capacitor/core';

/* ───────── 웹 ───────── */
const fromBrowser = (pos) => ({
  lat: pos.coords.latitude,
  lng: pos.coords.longitude,
  accuracy: pos.coords.accuracy,
  speed: pos.coords.speed,
  heading: pos.coords.heading,
  time: pos.timestamp || Date.now(),
});
const browserError = (e) => ({ code: e.code === 1 ? 'denied' : 'unavailable', message: e.message });

export const webProvider = {
  name: 'web',
  background: false,
  async watch(onFix, onError) {
    if (!('geolocation' in navigator)) {
      onError({ code: 'unsupported', message: 'geolocation 미지원' });
      return () => {};
    }
    const id = navigator.geolocation.watchPosition(
      (pos) => onFix(fromBrowser(pos)),
      (e) => onError(browserError(e)),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  },
};

/* ───────── Capacitor (안드로이드 / iOS) ───────── */
let bgPlugin = null;
export const capacitorProvider = {
  name: 'capacitor',
  background: true,
  async watch(onFix, onError) {
    bgPlugin ||= registerPlugin('BackgroundGeolocation');
    const id = await bgPlugin.addWatcher(
      {
        backgroundTitle: '위치를 가족과 공유하는 중',
        backgroundMessage: '앱에서 공유를 끄면 이 알림도 사라집니다.',
        requestPermissions: true,
        stale: false,
        distanceFilter: 15,
      },
      (loc, error) => {
        if (error) {
          onError({ code: error.code === 'NOT_AUTHORIZED' ? 'denied' : 'unavailable', message: error.message });
          return;
        }
        if (!loc) return;
        onFix({
          lat: loc.latitude,
          lng: loc.longitude,
          accuracy: loc.accuracy,
          speed: loc.speed,
          heading: loc.bearing,
          time: loc.time || Date.now(),
        });
      },
    );
    return () => bgPlugin.removeWatcher({ id });
  },
};

/* ───────── 공통 ───────── */
function pickProvider() {
  return Capacitor.isNativePlatform() ? capacitorProvider : webProvider;
}

let provider = pickProvider();
let stopWatch = null;
let runId = 0;
let lastFix = null;

export const locationService = {
  /** 백그라운드에서도 위치가 오는 환경인지 */
  get supportsBackground() {
    return provider.background;
  },
  setProvider(next) {
    this.stop();
    provider = next;
  },
  async start(onFix, onError = () => {}) {
    this.stop();
    const mine = ++runId;
    try {
      const stop = await provider.watch(
        (fix) => {
          if (mine !== runId) return;
          lastFix = fix;
          onFix(fix);
        },
        (err) => mine === runId && onError(err),
      );
      // 시작을 기다리는 사이 stop() 이 불렸다면 바로 정리한다
      if (mine !== runId) stop();
      else stopWatch = stop;
    } catch (e) {
      if (mine === runId) onError({ code: 'unavailable', message: String(e?.message || e) });
    }
  },
  stop() {
    runId++;
    stopWatch?.();
    stopWatch = null;
  },
  /** 지금 위치를 한 번만. 공유가 꺼져 있어도 SOS 때 쓴다. 못 구하면 null */
  async getCurrent(timeoutMs = 10_000) {
    if (lastFix && Date.now() - lastFix.time < 15_000) return lastFix;
    let stop = null;
    let done = false;
    const fix = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), timeoutMs);
      const end = (v) => { clearTimeout(timer); resolve(v); };
      provider.watch(end, () => end(null)).then((off) => { if (done) off(); else stop = off; }, () => end(null));
    });
    done = true;
    stop?.();
    return fix;
  },
  getLast() {
    return lastFix;
  },
};
