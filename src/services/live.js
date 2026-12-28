import { APP_VERSION, IS_STORE, WEB_URL } from '../config.js';
import { isNative, tracker } from '../native/bridge.js';
import { isNewer } from './update.js';

/**
 * 앱(아이폰·안드로이드)의 화면을 저절로 새것으로 바꾼다. 스토어나 설치 파일을 거치지 않는다.
 * 웹에 올린 kkiri/live.json(scripts/live-manifest.mjs)을 보고 바뀐 파일만 받아 두었다가,
 * 앱을 잠깐 닫았다 다시 볼 때(돌아온 뒤 20초 안) 갈아 끼운다. 받는 일과 되돌리는 일은 네이티브(Live.swift·Live.java)가 한다.
 */
const EVERY = 20 * 60_000;
const AWAY = 15_000;
let store = null; // 새 네이티브가 필요한 버전. 이때만 직접 받아야 한다
const watchers = new Set();
export const needStore = () => store;
export const onNeedStore = (cb) => { watchers.add(cb); return () => watchers.delete(cb); };

/** 무엇을 할지: 'none' | 'fetch' | 'store' */
export function plan(m, info, here) {
  if (!m?.version || !Array.isArray(m.files) || !isNewer(m.version, here)) return 'none';
  if (m.native > info.api) return 'store';
  return info.bad?.includes(m.version) ? 'none' : 'fetch';
}
/** 글을 쓰는 중이거나 창·SOS 가 떠 있으면 바꾸지 않는다 */
const busy = () => Boolean(document.querySelector('[role=dialog], [role=alertdialog], [role=alert]') || document.activeElement?.matches?.('input, textarea'));

export function startLive() {
  if (!isNative || IS_STORE) return;
  let ready = '';
  let last = 0;
  let hidden = 0;
  const here = APP_VERSION.replace(/^v/, '');
  const look = async () => {
    if (document.hidden || ready || Date.now() - last < EVERY) return;
    last = Date.now();
    try {
      const info = await tracker.live();
      const m = await (await fetch(`${WEB_URL}live.json?${last}`, { cache: 'no-store' })).json();
      const what = plan(m, info, here);
      if (what === 'store') { store = m.version; watchers.forEach((cb) => cb(store)); }
      if (what === 'fetch') { await tracker.liveFetch({ version: m.version, files: m.files.join('\n') }); ready = m.version; }
    } catch { last = Date.now() - EVERY + 60_000; /* 인터넷이 없거나 받다가 끊기면 1분 뒤부터 다시 본다 */ }
  };
  // 아이폰은 앱을 뒤로 보내자마자 화면을 재워, '숨겨짐'을 돌아온 뒤에야 알려 준다. 그래서 1초마다 뛰던 맥이 끊긴 길이로도 잰다
  let beat = Date.now();
  let away = false;
  let due = 0; // 돌아온 뒤 이때까지는 바꿔도 된다. 받는 일이 조금 늦게 끝나도 때를 놓치지 않게
  const pulse = () => {
    const now = Date.now();
    if (now - beat > AWAY || (hidden && now - hidden > AWAY)) away = true;
    beat = now;
    if (document.hidden) { hidden ||= now; return; }
    hidden = 0;
    if (away || (now < due && ready && busy())) due = now + 20_000; // 창을 닫으면 그때 바꾼다
    away = false;
    if (now < due && ready && !busy()) { due = 0; tracker.liveUse({ version: ready }).catch(() => { ready = ''; last = 0; }); return; }
    look();
  };
  setInterval(pulse, 1000);
  document.addEventListener('visibilitychange', pulse);
  // 화면이 실제로 그려졌을 때만 '잘 열렸다'고 알린다. 알리지 않으면 네이티브가 앞 화면으로 되돌린다
  const drawn = setInterval(() => {
    if (!document.querySelector('#root > .contents > *')) return; // 오류 안내(Rescue)만 떠 있으면 잘 열린 것이 아니다
    clearInterval(drawn);
    tracker.liveOk({ version: here }).catch(() => {});
    setTimeout(look, 4000);
  }, 1000);
}
