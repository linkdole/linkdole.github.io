/**
 * 아이폰 알림: 폰이 준 알림 주소와 내가 고른 장소별 알림을 서버(server/)에 맡긴다.
 * 안드로이드는 앱이 직접 확인해 알리므로(Inbox.java) 필요 없다.
 */
import { Capacitor } from '@capacitor/core';
import { tracker } from './bridge.js';
import { blockedIn, onBlock } from '../services/block.js';

export const hasPush = Capacitor.getPlatform() === 'ios';

export function createPush(store) {
  const on = hasPush && !store.isDemo;
  let token = null;
  let state = on ? 'ask' : 'none'; // none, ask, on, denied, wait(서버 준비 전), error
  let groups = [];
  let sent = '';
  let timer = 0;
  const heard = new Set();
  const say = (s) => { state = s; heard.forEach((f) => f(s)); };

  async function register() {
    const rooms = groups.map((g) => ({ gid: g.id, name: g.name, alerts: { ...g.alerts, blocked: Object.keys(blockedIn(g.id)) } }));
    const key = JSON.stringify([token, rooms]);
    if (!token || !rooms.length || key === sent) return;
    const r = await store.callServer('/register', { token, rooms });
    if (r.ready) sent = key; // 서버가 준비되기 전이면 다음에 다시 맡긴다
    say(r.ready ? 'on' : 'wait');
  }
  async function start() {
    try {
      // 위치 허용 창과 겹치지 않게, 위치를 먼저 묻고 난 뒤에 묻는다
      if ((await tracker.status()).permission === 'ask') return;
      if (!token) {
        const r = await tracker.push();
        if (!r.granted) return say('denied');
        token = r.token;
      }
      await register();
    } catch {
      say('error');
    }
  }
  const later = (ms) => { clearTimeout(timer); timer = setTimeout(start, ms); };
  if (on) {
    onBlock(() => later(300));
    tracker.addListener('status', () => { if (!token) later(1500); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && state !== 'on') later(1000); });
  }
  return {
    setGroups(list) { groups = list; if (on) later(1500); },
    state: () => state,
    listen(f) { heard.add(f); return () => heard.delete(f); },
    retry: () => (state === 'denied' ? tracker.openSettings() : start()),
    test: (gid) => store.callServer('/test', { token, gid }),
  };
}
