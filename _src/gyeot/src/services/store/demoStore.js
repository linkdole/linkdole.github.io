/**
 * 체험 모드 저장소. Firebase 키 없이 화면과 동작을 확인하기 위한 것으로,
 * 이 브라우저 메모리에만 있고 새로고침하면 처음으로 돌아간다. 가상 가족이 제주 시내를 돌아다닌다.
 */
import { locationService } from '../locationService.js';
import { makeInviteCode } from '../inviteCode.js';
import { distanceM } from '../geo.js';
import { statusFromSpeed } from '../motion.js';
import { dayKey } from '../time.js';

const HOME = { lat: 33.4996, lng: 126.5312 };
const SCHOOL = { lat: 33.5061, lng: 126.5236 };

// [위도, 경도, 그 지점까지 가는 속도 km/h]
const ROUTES = {
  self: [[33.4996, 126.5312, 4], [33.5009, 126.5308, 4], [33.5022, 126.5290, 5], [33.5061, 126.5236, 5], [33.5022, 126.5290, 5], [33.4996, 126.5312, 5]],
  bus: [[33.4890, 126.4980, 40], [33.4925, 126.5085, 42], [33.4958, 126.5190, 38], [33.4989, 126.5262, 30], [33.5105, 126.5290, 45], [33.5140, 126.5420, 45], [33.4890, 126.4980, 45]],
  walk: [[33.5061, 126.5236, 4], [33.5085, 126.5222, 4], [33.5102, 126.5255, 4], [33.5061, 126.5236, 4]],
  stay: [[33.5012, 126.5398, 0]],
};

function along(route, seconds) {
  const legs = [];
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    const a = { lat: route[i - 1][0], lng: route[i - 1][1] };
    const b = { lat: route[i][0], lng: route[i][1] };
    const secs = distanceM(a, b) / (route[i][2] / 3.6);
    legs.push({ a, b, secs, kmh: route[i][2] });
    total += secs;
  }
  if (!legs.length) return { lat: route[0][0], lng: route[0][1], kmh: 0 };
  let t = ((seconds % total) + total) % total;
  for (const l of legs) {
    if (t <= l.secs) {
      const k = t / l.secs;
      return { lat: l.a.lat + (l.b.lat - l.a.lat) * k, lng: l.a.lng + (l.b.lng - l.a.lng) * k, kmh: l.kmh };
    }
    t -= l.secs;
  }
  return { ...legs[0].a, kmh: 0 };
}

const CASTS = [
  [
    { nickname: '엄마', emoji: '👩', color: '#D9691F', route: 'bus', battery: 82, offset: 240 },
    { nickname: '아들', emoji: '👦', color: '#2F6DB5', route: 'walk', battery: 37, offset: 60 },
    { nickname: '할머니', emoji: '👵', color: '#5B4B9A', route: 'stay', battery: 14, offset: 0 },
  ],
  [
    { nickname: '민수', emoji: '🐻', color: '#4E7D2A', route: 'bus', battery: 61, offset: 700 },
    { nickname: '지영', emoji: '🐰', color: '#B23A5E', route: 'walk', battery: 90, offset: 500 },
  ],
];

export function createDemoStore() {
  const began = Date.now();
  const uid = 'demo-me';
  const groups = new Map();
  let myGroups = [];
  const listeners = new Set();
  let made = 0;

  const bump = () => listeners.forEach((l) => l.run());
  const watch = (read, cb) => {
    const l = { run: () => { const v = read(); if (v !== undefined) cb(v); } };
    listeners.add(l);
    queueMicrotask(() => listeners.has(l) && l.run());
    return () => listeners.delete(l);
  };
  const at = (g) => groups.get(g);

  // 내 위치도 가상으로: locationService 의 provider 만 바꿔 끼우면 된다는 예시이기도 하다
  locationService.setProvider({
    name: 'demo',
    background: false,
    async watch(onFix) {
      const emit = () => {
        const p = along(ROUTES.self, 70 + (Date.now() - began) / 1000);
        onFix({ lat: p.lat, lng: p.lng, accuracy: 8, speed: p.kmh / 3.6, heading: null, time: Date.now() });
      };
      emit();
      const id = setInterval(emit, 2000);
      return () => clearInterval(id);
    },
  });

  const simLocation = (m, now) => {
    const p = along(ROUTES[m.route], m.offset + (now - began) / 1000);
    return { lat: p.lat, lng: p.lng, accuracy: 10, speedKmh: p.kmh, status: statusFromSpeed(p.kmh), battery: m.battery, charging: false };
  };

  setInterval(() => {
    const now = Date.now();
    for (const g of groups.values()) {
      for (const m of g.cast) {
        if (!g.members.has(m.id)) continue;
        const loc = simLocation(m, now);
        g.locations[m.id] = { ...loc, updatedAt: m.route === 'stay' ? began - 14 * 60_000 : now };
        if (m.route !== 'stay') (g.tracks[m.id] ||= []).push({ t: now, lat: loc.lat, lng: loc.lng, v: loc.speedKmh, s: loc.status });
      }
    }
    bump();
  }, 3000);

  function seed(g) {
    const now = Date.now();
    const cast = CASTS[made++ % CASTS.length].map((m, i) => ({ ...m, id: `${g.id}-${i}` }));
    g.cast = cast;
    cast.forEach((m, i) => {
      g.members.set(m.id, { id: m.id, nickname: m.nickname, emoji: m.emoji, color: m.color, sharing: true, joinedAt: now + i + 1 });
      g.locations[m.id] = { ...simLocation(m, now), updatedAt: m.route === 'stay' ? began - 14 * 60_000 : now };
      g.tracks[m.id] = [];
      if (m.route !== 'stay') {
        for (let t = now - 25 * 60_000; t < now; t += 20_000) {
          const p = simLocation(m, t);
          g.tracks[m.id].push({ t, lat: p.lat, lng: p.lng, v: p.speedKmh, s: p.status });
        }
      }
    });
    g.places.push(
      { id: 'p-home', name: '집', kind: 'home', ...HOME, radius: 100, notify: true, createdAt: 1 },
      { id: 'p-school', name: '학교', kind: 'school', ...SCHOOL, radius: 150, notify: true, createdAt: 2 },
    );
    const ev = (m, type, place, min) => g.events.push({ id: `s${min}`, type, uid: m.id, nickname: m.nickname, placeId: place, placeName: place === 'p-home' ? '집' : '학교', notify: true, at: now - min * 60_000 });
    ev(cast[1], 'leave', 'p-home', 52);
    ev(cast[1], 'arrive', 'p-school', 31);
    ev(cast[0], 'leave', 'p-home', 26);
  }

  const range = (g, from, to) => g.events.filter((e) => e.at >= from && (!to || e.at < to)).sort((a, b) => b.at - a.at);
  const wait = () => new Promise((r) => setTimeout(r, 250));

  return {
    isDemo: true,
    async signIn() { return uid; },
    subscribeMyGroups: (_u, cb) => watch(() => myGroups, cb),

    async createGroup(_u, name, profile) {
      await wait();
      const id = `demo-${made + 1}`;
      const g = { id, name, ownerUid: uid, inviteCode: makeInviteCode(), members: new Map(), locations: {}, places: [], events: [], tracks: {}, cast: [] };
      g.members.set(uid, { id: uid, ...profile, sharing: true, joinedAt: Date.now() });
      seed(g);
      groups.set(id, g);
      myGroups = [...myGroups, { id, name, ...profile, sharing: true, joinedAt: Date.now() }];
      bump();
      return id;
    },
    async findGroup(code) {
      const g = [...groups.values()].find((x) => x.inviteCode === code);
      return g ? { groupId: g.id, name: g.name } : null;
    },
    async joinGroup(_u, code, profile) {
      await wait();
      const found = await this.findGroup(code);
      if (!found) throw new Error('체험 모드에서는 이 브라우저에서 만든 그룹의 코드로만 입장할 수 있습니다.');
      const g = at(found.groupId);
      g.members.set(uid, { id: uid, ...profile, sharing: true, joinedAt: Date.now() });
      if (!myGroups.some((x) => x.id === g.id)) myGroups = [...myGroups, { id: g.id, name: g.name, ...profile, sharing: true, joinedAt: Date.now() }];
      bump();
      return g.id;
    },
    async leaveGroup(_u, gid) { groups.delete(gid); myGroups = myGroups.filter((g) => g.id !== gid); bump(); },
    async forgetGroup(u, gid) { return this.leaveGroup(u, gid); },
    async removeMember(gid, id) { at(gid).members.delete(id); delete at(gid).locations[id]; delete at(gid).tracks[id]; return this.renewCode(gid); },
    async renameGroup(gid, name) { at(gid).name = name; myGroups = myGroups.map((g) => (g.id === gid ? { ...g, name } : g)); bump(); },
    async renewCode(gid) { at(gid).inviteCode = makeInviteCode(); bump(); return at(gid).inviteCode; },
    async updateProfile(_u, gid, patch) {
      at(gid).members.set(uid, { ...at(gid).members.get(uid), ...patch });
      myGroups = myGroups.map((g) => (g.id === gid ? { ...g, ...patch } : g));
      bump();
    },
    async syncGroupName() {},
    async setSharing(u, gid, sharing) { await this.updateProfile(u, gid, { sharing }); if (!sharing) { delete at(gid).locations[uid]; bump(); } },

    subscribeGroup: (gid, cb) => watch(() => { const g = at(gid); return g && { id: g.id, name: g.name, ownerUid: g.ownerUid, inviteCode: g.inviteCode }; }, cb),
    subscribeMembers: (gid, cb) => watch(() => at(gid) && [...at(gid).members.values()], cb),
    subscribeLocations: (gid, cb) => watch(() => at(gid) && { ...at(gid).locations }, cb),
    subscribePlaces: (gid, cb) => watch(() => at(gid) && [...at(gid).places], cb),
    subscribeEvents: (gid, { from, to }, cb) => watch(() => at(gid) && range(at(gid), from, to), cb),

    async savePlace(gid, { id, ...data }) {
      const g = at(gid);
      if (id) g.places = g.places.map((p) => (p.id === id ? { ...p, ...data } : p));
      else g.places.push({ id: crypto.randomUUID(), ...data, createdAt: Date.now() });
      bump();
    },
    async deletePlace(gid, id) { at(gid).places = at(gid).places.filter((p) => p.id !== id); bump(); },
    async writeLocation(gid, u, data) { if (at(gid)) { at(gid).locations[u] = { ...data, battery: data.battery ?? 74 }; bump(); } },
    async addEvent(gid, ev) { at(gid).events.push({ id: `${ev.uid}_${ev.placeId}_${ev.at}`, ...ev }); bump(); },
    async appendTrack(gid, u, point) { (at(gid).tracks[u] ||= []).push(point); bump(); },
    subscribeRecentTracks: (gid, from, cb) => watch(() => at(gid) && Object.fromEntries(Object.entries(at(gid).tracks).map(([k, v]) => [k, v.filter((p) => p.t >= from)])), cb),
    subscribeDayTrack: (gid, u, day, cb) => watch(() => at(gid) && (at(gid).tracks[u] || []).filter((p) => dayKey(p.t) === day), cb),
    async clearMyHistory(_u, gid) { at(gid).tracks[uid] = []; at(gid).events = at(gid).events.filter((e) => e.uid !== uid); bump(); },
    async pruneTracks() {},
  };
}
