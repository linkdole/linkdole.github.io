/** 아이폰·안드로이드 앱 안의 위치 추적기(native/tracker)와 이야기하는 곳. 웹에서는 쓰지 않는다. */
import { fromNative, setSelfFix } from '../services/selfFix.js';
import { blockedIn, onBlock } from '../services/block.js';
import { Capacitor, SystemBars, SystemBarsStyle, registerPlugin } from '@capacitor/core';

export const isNative = Capacitor.isNativePlatform();
export const isAndroid = Capacitor.getPlatform() === 'android';
export const tracker = isNative ? registerPlugin('KkiriTracker') : null;

/** 폰 맨 위 시계 글씨: 어두운 화면이면 흰색 */
export const statusBar = (dark) => { if (isNative) SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {}); };

/** 초대장의 '앱에서 들어가기'(kkiri://join?...)로 열렸을 때. 앱이 꺼져 있었어도 한 번은 받는다 */
export function onAppLink(cb) {
  if (!tracker) return undefined;
  const take = () => tracker.takeLink().then((r) => r.url && cb(r.url), () => {});
  take();
  const h = tracker.addListener('link', take);
  return () => { h.then((x) => x.remove()); };
}

/**
 * 화면이 하는 일은 '누구에게, 어떤 장소를 기준으로' 를 알려 주는 것뿐이다.
 * 위치를 읽고 올리는 일은 앱이 닫혀 있어도 네이티브가 혼자 한다.
 */
export function createNativeTracker({ store, uid, onSelf, onError }) {
  const rooms = new Map(); // groupId -> { nickname, alerts, places, unsub }
  let last = '';
  let timer = null;
  let off = null;
  let offFix = null;
  tracker.addListener('fix', (f) => setSelfFix(fromNative(f))).then((h) => { offFix = h; });

  const check = (s) => (s.permission === 'denied' ? onError({ code: 'denied' }) : onSelf());
  tracker.addListener('status', check).then((h) => { off = h; });

  function push() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const list = [...rooms].map(([gid, r]) => ({ gid, nickname: r.nickname, places: r.places, alerts: { ...r.alerts, blocked: Object.keys(blockedIn(gid)) } }));
      if (list.some((r) => !r.places)) return; // 장소를 다 읽은 뒤 한 번에
      const json = JSON.stringify({ ...store.credentials(), uid, rooms: list });
      if (json === last) return;
      last = json;
      tracker.configure({ json }).then(check, () => { last = ''; });
    }, 200);
  }

  const offBlock = onBlock(() => push());
  return {
    setGroups(groups) {
      const on = new Map(groups.filter((g) => g.sharing).map((g) => [g.id, g]));
      for (const [gid, room] of rooms) if (!on.has(gid)) { room.unsub(); rooms.delete(gid); }
      for (const [gid, g] of on) {
        const existing = rooms.get(gid);
        if (existing) { existing.nickname = g.nickname; existing.alerts = g.alerts || {}; continue; }
        const room = { nickname: g.nickname, alerts: g.alerts || {}, places: null, unsub: () => {} };
        rooms.set(gid, room);
        room.unsub = store.subscribePlaces(gid, (places) => {
          room.places = places.map(({ id, name, lat, lng, radius, notify }) => ({ id, name, lat, lng, radius, notify: Boolean(notify) }));
          push();
        }, () => {});
      }
      push();
    },
    forgetVisited(gid) { tracker.forget({ gid }).catch(() => {}); },
    retry() { tracker.status().then((s) => (s.permission === 'denied' ? tracker.openSettings() : tracker.ask())).catch(() => {}); },
    destroy() {
      for (const room of rooms.values()) room.unsub();
      rooms.clear();
      clearTimeout(timer);
      offBlock();
      off?.remove();
      offFix?.remove();
      setSelfFix(null);
    },
  };
}
