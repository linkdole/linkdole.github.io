/**
 * 체험 모드 저장소. Firebase 키 없이 모든 화면과 동작을 눌러 보기 위한 것으로,
 * 이 브라우저 메모리에만 있고 새로고침하면 처음으로 돌아간다. 가상 가족이 제주 시내를 돌아다닌다.
 */
import { addHit, makeAnswer, makeWish, weekOf, wishTime } from '../play.js';
import { locationService } from '../locationService.js';
import { currentStay, evaluateGeofences } from '../geofence.js';
import { cellsBetween } from '../hexGrid.js';
import { emojiSrc } from '../../emoji.js';
import { makeInviteCode } from '../inviteCode.js';
import { bearing, distanceM } from '../geo.js';
import { statusFromSpeed } from '../motion.js';
import { dayKey } from '../time.js';

/** 체험판 가족이 미리 해 둔 '다 같이' */
const playSample = (i, now) => ({
  raid: addHit({ won: i ? [] : [weekOf(now - 7 * 86_400_000)] }, [148, 96, 61][i] || 40, now),
  ...(i !== 1 && { ask: makeAnswer(null, ['음, 이건 어렵다', '', '만나면 말해 줄게'][i] || '비밀이야', now) }),
  ...(i !== 2 && wishTime(now) && { wish: makeWish(['우리 가족 모두 건강하기', '시험에 꼭 붙기'][i] || '여행 가기', wishTime(now).year) }),
});

const MIN = 60_000;
export const DEMO_CODE = 'JEJU22';

// [위도, 경도, 그 지점까지 가는 속도 km/h]
const ROUTES = {
  self: [[33.4996, 126.5312, 4], [33.5009, 126.5308, 4], [33.5022, 126.5290, 5], [33.5061, 126.5236, 5], [33.5022, 126.5290, 5], [33.4996, 126.5312, 5]],
  bus: [[33.4890, 126.4980, 40], [33.4925, 126.5085, 42], [33.4958, 126.5190, 38], [33.4989, 126.5262, 30], [33.5105, 126.5290, 45], [33.5140, 126.5420, 45], [33.4890, 126.4980, 45]],
  walk: [[33.5061, 126.5236, 4], [33.5085, 126.5222, 4], [33.5102, 126.5255, 4], [33.5061, 126.5236, 4]],
  east: [[33.5170, 126.5560, 35], [33.5120, 126.5480, 38], [33.5050, 126.5440, 32], [33.5010, 126.5560, 40], [33.5170, 126.5560, 40]],
};
// 예전에 다녀온 곳 (다녀온 동네 색칠용)
const TRIPS = [
  [[33.5140, 126.5420], [33.5175, 126.5265], [33.5160, 126.5120], [33.5080, 126.5030], [33.4996, 126.5312]],
  [[33.4996, 126.5312], [33.4900, 126.5400], [33.4830, 126.5300], [33.4860, 126.5150], [33.4925, 126.5085]],
  [[33.5061, 126.5236], [33.5061, 126.5420], [33.4960, 126.5470], [33.4996, 126.5312]],
];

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
  let t = ((seconds % total) + total) % total;
  for (const l of legs) {
    if (t <= l.secs) {
      const k = t / l.secs;
      return { lat: l.a.lat + (l.b.lat - l.a.lat) * k, lng: l.a.lng + (l.b.lng - l.a.lng) * k, kmh: l.kmh, heading: l.kmh ? bearing(l.a, l.b) : null };
    }
    t -= l.secs;
  }
  return { ...legs[0].a, kmh: 0 };
}

const SCENES = [
  {
    cast: [
      { nickname: '엄마', emoji: '👩', color: '#D9691F', route: 'bus', battery: 82, offset: 240 },
      { nickname: '민지', emoji: '👧', color: '#B23A5E', stay: [33.5023, 126.5203], stayMin: 45, battery: 37 },
      { nickname: '아들', emoji: '👦', color: '#82578d', route: 'walk', battery: 64, offset: 60 },
      { nickname: '할머니', emoji: '👵', color: '#5B4B9A', stay: [33.4992, 126.5308], stayMin: 135, battery: 58, charging: true },
      { nickname: '할아버지', emoji: '👴', color: '#8A5A2B', stay: [33.4993, 126.5310], stayMin: 40, battery: 91 },
    ],
    places: [
      { id: 'home', name: '집', kind: 'home', lat: 33.4996, lng: 126.5312, radius: 100 },
      { id: 'school', name: '학교', kind: 'school', lat: 33.5061, lng: 126.5236, radius: 150 },
      { id: 'academy', name: '학원', kind: 'academy', lat: 33.5023, lng: 126.5203, radius: 80 },
      { id: 'stop', name: '집 근처 정류장', kind: 'stop', lat: 33.4989, lng: 126.5262, radius: 100 },
      { id: 'pier', name: '탑동 바닷가', kind: 'etc', lat: 33.5175, lng: 126.5265, radius: 200 },
    ],
    memories: [
      { place: 'pier', by: 0, art: ['#f7b267', '#b4506a', '🌅'], memo: '다 같이 본 노을', days: 6 },
      { place: 'school', by: 2, art: ['#decfe2', '#6fae7c', '🏃'], memo: '운동회 계주 1등', days: 21 },
      { place: 'home', by: 3, art: ['#f6e3c5', '#d98a4b', '🎂'], memo: '할머니 생신', days: 12 },
      { place: 'academy', by: 1, emoji: '🎵', memo: '피아노 한 곡 끝낸 날', days: 3 },
    ],
  },
  {
    cast: [
      { nickname: '이모', emoji: '🐰', color: '#4E7D2A', route: 'east', battery: 61, offset: 90 },
      { nickname: '외할아버지', emoji: '👴', color: '#8A5A2B', stay: [33.5170, 126.5562], stayMin: 320, battery: 91, charging: true },
      { nickname: '사촌', emoji: '🐻', color: '#82578d', stay: [33.5100, 126.5470], stayMin: 0, battery: 12, stale: true },
    ],
    places: [
      { id: 'home', name: '외갓집', kind: 'home', lat: 33.5170, lng: 126.5560, radius: 120 },
      { id: 'market', name: '시장', kind: 'etc', lat: 33.5120, lng: 126.5480, radius: 150 },
    ],
    memories: [{ place: 'home', by: 0, art: ['#fbd38a', '#e07b2f', '🌷'], memo: '마당에서 고기 굽던 날', days: 30 }],
  },
];

/** 체험용 그림 사진 */
function sampleArt([top, bottom, emoji], size, img) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  g.fillStyle = 'rgba(255,255,255,.28)';
  g.beginPath();
  g.ellipse(size * 0.5, size * 1.02, size * 0.8, size * 0.32, 0, 0, 7);
  g.fill();
  g.fillStyle = '#000';
  g.font = `${size * 0.42}px serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (img) g.drawImage(img, size * 0.24, size * 0.22, size * 0.52, size * 0.52);
  else g.fillText(emoji, size / 2, size * 0.52);
  return c.toDataURL('image/jpeg', 0.85);
}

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
  const wait = () => new Promise((r) => setTimeout(r, 250));

  // 내 위치도 가상으로: locationService 의 provider 만 바꿔 끼우면 된다는 예시이기도 하다
  locationService.setProvider({
    name: 'demo',
    background: false,
    async watch(onFix) {
      const emit = () => {
        const p = along(ROUTES.self, 330 + (Date.now() - began) / 1000);
        onFix({ lat: p.lat, lng: p.lng, accuracy: 8, speed: p.kmh / 3.6, heading: null, time: Date.now() });
      };
      emit();
      const id = setInterval(emit, 2000);
      return () => clearInterval(id);
    },
  });

  const position = (m, t) =>
    m.stay ? { lat: m.stay[0], lng: m.stay[1], kmh: 0 } : along(ROUTES[m.route], m.offset + (t - began) / 1000);

  const pushEvent = (g, ev) => {
    g.events.push({ id: `${ev.uid}_${ev.placeId || ev.type}_${ev.at}_${g.events.length}`, ...ev });
  };
  const paint = (g, id, cells) => {
    g.visited[id] = [...new Set([...(g.visited[id] || []), ...cells])];
  };

  function step(g, m, now) {
    const p = position(m, now);
    const { state, events } = evaluateGeofences(m.fences || {}, g.places, { ...p, accuracy: 10 }, now);
    if (!m.fences && m.stayMin) for (const s of Object.values(state)) s.since = now - m.stayMin * MIN;
    m.fences = state;
    for (const { type, place } of events) {
      pushEvent(g, { type, uid: m.id, nickname: m.nickname, placeId: place.id, placeName: place.name, notify: place.notify, at: now });
    }
    g.locations[m.id] = {
      lat: p.lat, lng: p.lng, accuracy: 10, speedKmh: p.kmh, status: statusFromSpeed(p.kmh), heading: p.heading ?? null,
      battery: m.battery, charging: Boolean(m.charging), place: currentStay(state, g.places),
      updatedAt: m.stale ? began - 14 * MIN : now,
    };
    if (m.route) {
      const track = (g.tracks[m.id] ||= []);
      paint(g, m.id, cellsBetween(track.at(-1), p));
      track.push({ t: now, lat: p.lat, lng: p.lng, v: p.kmh, s: statusFromSpeed(p.kmh) });
    }
  }

  setInterval(() => {
    const now = Date.now();
    for (const g of groups.values()) for (const m of g.cast) if (g.members.has(m.id)) step(g, m, now);
    bump();
  }, 3000);

  function makeGroup(id, name, code, ownerUid) {
    const scene = SCENES[made++ % SCENES.length];
    const now = Date.now();
    const g = { id, name, ownerUid, inviteCode: code, members: new Map(), locations: {}, places: [], events: [], tracks: {}, visited: {}, sos: {}, memories: [] };
    g.places = scene.places.map((p, i) => ({ ...p, notify: true, createdAt: i }));
    g.cast = scene.cast.map((m, i) => ({ ...m, id: `${id}-${i}` }));
    const home = g.places[0];
    g.cast.forEach((m, i) => {
      g.members.set(m.id, { id: m.id, nickname: m.nickname, emoji: m.emoji, color: m.color, sharing: true, joinedAt: now + i + 1, ...playSample(i, now), ...(scene === SCENES[0] && i === 1 && { mood: { id: 'study', at: now } }), ...(scene === SCENES[0] && i === 0 && { trip: { name: home.name, lat: home.lat, lng: home.lng, radius: home.radius, startM: 5200, at: now } }) });
      if (m.route) {
        const from = Math.max(now - 25 * MIN, new Date(now).setHours(0, 0, 0, 0));
        g.tracks[m.id] = [];
        for (let t = from; t < now; t += 15_000) {
          const p = position(m, t);
          paint(g, m.id, cellsBetween(g.tracks[m.id].at(-1), p));
          g.tracks[m.id].push({ t, lat: p.lat, lng: p.lng, v: p.kmh, s: statusFromSpeed(p.kmh) });
        }
      } else {
        // 머무는 사람도 오늘 온 길을 보여 준다
        const [lat, lng] = m.stay;
        const arrive = now - m.stayMin * MIN;
        g.tracks[m.id] = [[0.006, 0.004], [0.004, 0.0035], [0.0035, 0.001], [0.001, 0.0008], [0, 0]]
          .map(([a, b], k) => ({ t: arrive - (4 - k) * 3 * MIN, lat: lat + a, lng: lng + b, v: k ? 5 : 0, s: k ? 'walk' : 'still' }))
          .filter((p) => dayKey(p.t) === dayKey(now));
      }
      const trip = TRIPS[i % TRIPS.length].map(([lat, lng]) => ({ lat, lng }));
      trip.forEach((p, k) => paint(g, m.id, cellsBetween(trip[k - 1], p)));
      step(g, m, now);
    });
    scene.memories.forEach((x, i) => {
      const who = g.cast[x.by];
      const place = g.places.find((p) => p.id === x.place);
      const thumb = x.art ? sampleArt(x.art, 112) : null;
      if (thumb) place.cover = thumb;
      g.memories.push({
        id: `mem${i}`, placeId: place.id, placeName: place.name, uid: who.id, nickname: who.nickname,
        photo: x.art ? sampleArt(x.art, 640) : null, thumb, emoji: x.emoji || null, memo: x.memo, at: now - x.days * 86400_000,
      });
    });
    if (scene === SCENES[0]) {
      const past = (m, type, pid, min, extra) => {
        const place = g.places.find((p) => p.id === pid);
        pushEvent(g, { type, uid: m.id, nickname: m.nickname, placeId: pid, placeName: place?.name, notify: true, at: now - min * MIN, ...extra });
      };
      past(g.cast[2], 'leave', 'home', 52);
      past(g.cast[1], 'arrive', 'academy', 45);
      past(g.cast[2], 'arrive', 'school', 31);
      past(g.cast[0], 'arrive', 'stop', 26);
      past(g.cast[0], 'msg', null, 2, { text: '버스 탔어' });
    }
    // 3D 그림을 받으면 체험용 사진을 다시 그린다
    scene.memories.forEach((x, i) => {
      if (!x.art) return;
      const img = new Image();
      img.onload = () => {
        const thumb = sampleArt(x.art, 112, img);
        const old = g.memories.find((m) => m.id === `mem${i}`)?.thumb;
        g.memories = g.memories.map((m) => (m.id === `mem${i}` ? { ...m, thumb, photo: sampleArt(x.art, 640, img) } : m));
        g.places = g.places.map((p) => (old && p.cover === old ? { ...p, cover: thumb } : p));
        bump();
      };
      img.src = emojiSrc(x.art[2]);
    });
    groups.set(id, g);
    return g;
  }

  /** 가상 가족의 답장 */
  function reply(gid, m, text, ms = 3500) {
    setTimeout(() => {
      const g = at(gid);
      if (!g?.members.has(m?.id)) return;
      pushEvent(g, { type: 'msg', uid: m.id, nickname: m.nickname, to: uid, toName: g.members.get(uid)?.nickname, text, at: Date.now() });
      bump();
    }, ms);
  }
  const REPLIES = { '❤️': '❤️', '👍': '👍', '😂': '😂', '전화 줘': '바로 할게', '버스 탔어': '조심히 와', '곧 도착': '기다릴게', '도착했어': '확인했어' };

  function enter(g, profile) {
    g.members = new Map([[uid, { id: uid, ...profile, sharing: true, joinedAt: Date.now() }], ...g.members]);
    if (!g.visited[uid]) {
      const trip = [...TRIPS[1], ...TRIPS[2]].map(([lat, lng]) => ({ lat, lng }));
      trip.forEach((p, k) => paint(g, uid, cellsBetween(trip[k - 1], p)));
      const t0 = Date.now() - 24 * MIN;
      g.tracks[uid] = [[33.4960, 126.5470], [33.4990, 126.5440], [33.5012, 126.5398], [33.5000, 126.5350], [33.4996, 126.5312]]
        .map(([lat, lng], k) => ({ t: t0 + k * 5 * MIN, lat, lng, v: 5, s: 'walk' })).filter((p) => dayKey(p.t) === dayKey(Date.now()));
    }
    if (!myGroups.some((x) => x.id === g.id)) myGroups = [...myGroups, { id: g.id, name: g.name, ...profile, sharing: true, joinedAt: Date.now() }];
    bump();
    return g.id;
  }

  /** 체험용 잔 곳: 대부분 집, 가끔 여행 */
  const demoNights = (g) => {
    const home = g.places.find((p) => p.kind === 'home') || { lat: 33.4996, lng: 126.5312 };
    const trips = { 5: [35.1587, 129.1604], 6: [35.1587, 129.1604], 12: [33.2541, 126.4125], 20: [34.6687, 135.5013], 21: [34.6687, 135.5013], 22: [34.6687, 135.5013] };
    return Object.fromEntries([uid, ...g.cast.map((m) => m.id)].map((id, who) => [id, {
      ...Object.fromEntries(Array.from({ length: 26 }, (_, i) => i + 1).map((i) => {
        const t = trips[i] && who < (i === 12 ? 2 : 3) ? { lat: trips[i][0], lng: trips[i][1] } : { lat: home.lat, lng: home.lng };
        return [dayKey(Date.now() - i * 86400_000), t];
      })), ...g.nights?.[id],
    }]));
  };
  const range = (g, from, to) => g.events.filter((e) => e.at >= from && (!to || e.at < to)).sort((a, b) => b.at - a.at);
  const newest = (list) => [...list].sort((a, b) => b.at - a.at);

  return {
    isDemo: true,
    async signIn() { return uid; },
    subscribeMyGroups: (_u, cb) => watch(() => myGroups, cb),

    async setAlert(_u, gid, placeId, alert) {
      myGroups = myGroups.map((g) => (g.id === gid ? { ...g, alerts: { ...g.alerts, [placeId]: alert } } : g));
      bump();
    },
    async createGroup(_u, name, profile) {
      await wait();
      return enter(makeGroup(`demo-${made + 1}`, name, makeInviteCode(), uid), profile);
    },
    async findGroup(code) {
      if (code === DEMO_CODE && !groups.has('demo-family2')) {
        made = Math.max(made, 1); // 두 번째 가족 장면을 쓴다
        const g = makeGroup('demo-family2', '외갓집', DEMO_CODE, 'demo-family2-0');
        return { groupId: g.id, name: g.name };
      }
      const g = [...groups.values()].find((x) => x.inviteCode === code);
      return g ? { groupId: g.id, name: g.name } : null;
    },
    async joinGroup(_u, code, profile) {
      await wait();
      const found = await this.findGroup(code);
      if (!found) throw new Error(`체험 모드에서는 이 브라우저에서 만든 코드나 체험용 코드 ${DEMO_CODE}로만 입장할 수 있습니다.`);
      return enter(at(found.groupId), profile);
    },
    async leaveGroup(_u, gid) { groups.delete(gid); myGroups = myGroups.filter((g) => g.id !== gid); bump(); },
    async deleteMe(u, gids) { for (const g of gids) await this.leaveGroup(u, g); },
    async forgetGroup(u, gid) { return this.leaveGroup(u, gid); },
    async removeMember(gid, id, { newCode = false } = {}) {
      const g = at(gid);
      g.members.delete(id);
      for (const k of ['locations', 'tracks', 'visited', 'sos']) delete g[k][id];
      if (newCode) await this.renewCode(gid);
      bump();
    },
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
    async writeLocation(gid, u, data) {
      if (at(gid)) { at(gid).locations[u] = { ...data, battery: data.battery ?? 74, charging: Boolean(data.charging) }; bump(); }
    },
    async addEvent(gid, ev) {
      const g = at(gid);
      pushEvent(g, ev);
      bump();
      if (ev.uid !== uid) return;
      if (ev.type === 'msg') reply(gid, g.cast.find((m) => m.id === ev.to) || g.cast[0], REPLIES[ev.text] || '확인했어');
      if (ev.type === 'sos') reply(gid, g.cast[0], '지금 갈게', 4000);
    },
    async appendTrack(gid, u, point) { (at(gid).tracks[u] ||= []).push(point); bump(); },
    subscribeDayTrack: (gid, u, day, cb) => watch(() => at(gid) && (at(gid).tracks[u] || []).filter((p) => dayKey(p.t) === day), cb),
    async readTracks(gid, u, days) {
      const out = {};
      // 체험용 지난 사흘: 저녁부터 아침까지 다 같이 집에 있었다
      const home = at(gid).places[0];
      const who = [uid, ...at(gid).cast.map((m) => m.id)].indexOf(u);
      for (let i = 1; home && i <= 3; i++) {
        const t = new Date(Date.now() - i * 86400_000).setHours(18, 0, 0, 0) + who * 70 * MIN;
        if (days.includes(dayKey(t))) out[dayKey(t)] = [{ t, lat: home.lat, lng: home.lng, v: 0, s: 'still' }, { t: t + 12 * 60 * MIN, lat: home.lat + 0.01, lng: home.lng + 0.004 * who, v: 0, s: 'still' }];
      }
      for (const p of at(gid).tracks[u] || []) if (days.includes(dayKey(p.t))) (out[dayKey(p.t)] ||= []).push(p);
      return out;
    },
    async visitCounts(gid, ids) { return Object.fromEntries(ids.map((id, i) => [id, at(gid).events.filter((e) => e.placeId === id && e.type === 'arrive').length + [38, 21, 12, 9, 3][i % 5]])); },
    async setTrip(gid, u, trip) { at(gid).members.set(u, { ...at(gid).members.get(u), trip }); bump(); },
    async setMood(gid, u, mood) { at(gid).members.set(u, { ...at(gid).members.get(u), mood }); bump(); },
    async addVisited(gid, u, cells) { paint(at(gid), u, cells); bump(); },
    async saveNights(gid, u, found) { (at(gid).nights ||= {})[u] = { ...at(gid).nights?.[u], ...found }; bump(); },
    subscribeNights: (gid, cb) => watch(() => at(gid) && demoNights(at(gid)), cb),
    subscribeVisited: (gid, cb) => watch(() => at(gid) && { ...at(gid).visited }, cb),

    async sendSos(gid, u, data) { at(gid).sos[u] = data; bump(); },
    async updateSos(gid, u, patch) { if (at(gid)?.sos[u]) { at(gid).sos[u] = { ...at(gid).sos[u], ...patch }; bump(); } },
    async clearSos(gid, u) { delete at(gid).sos[u]; bump(); },
    subscribeSos: (gid, cb) => watch(() => at(gid) && Object.entries(at(gid).sos).map(([id, s]) => ({ id, ...s })), cb),

    subscribeAlbum: (gid, count, cb) => watch(() => at(gid) && newest(at(gid).memories).slice(0, count), cb),
    subscribePlaceMemories: (gid, placeId, cb) => watch(() => at(gid) && newest(at(gid).memories.filter((m) => m.placeId === placeId)), cb),
    async addMemory(gid, memory) {
      const g = at(gid);
      g.memories.push({ id: crypto.randomUUID(), ...memory });
      if (memory.thumb) g.places = g.places.map((p) => (p.id === memory.placeId ? { ...p, cover: memory.thumb } : p));
      bump();
    },
    async deleteMemory(gid, memory) {
      const g = at(gid);
      g.memories = g.memories.filter((m) => m.id !== memory.id);
      const next = newest(g.memories.filter((m) => m.placeId === memory.placeId && m.thumb))[0];
      g.places = g.places.map((p) => (p.id === memory.placeId && p.cover === memory.thumb ? { ...p, cover: next?.thumb || null } : p));
      bump();
    },

    async clearMyHistory(_u, gid) {
      const g = at(gid);
      g.tracks[uid] = [];
      g.visited[uid] = [];
      if (g.nights) delete g.nights[uid];
      g.events = g.events.filter((e) => e.uid !== uid);
      bump();
    },
    async pruneTracks() {},

    /** 설정 화면의 '체험해 보기' 버튼들: 가족이 보낸 것처럼 바로 받아 본다 */
    demo: {
      arrive(gid) {
        const g = at(gid);
        const m = g.cast.find((x) => g.members.has(x.id));
        const place = g.places[0];
        if (!m || !place) return;
        m.flip = !m.flip;
        pushEvent(g, { type: m.flip ? 'arrive' : 'leave', uid: m.id, nickname: m.nickname, placeId: place.id, placeName: place.name, notify: true, at: Date.now() });
        bump();
      },
      message(gid) {
        const g = at(gid);
        const m = g.cast.find((x) => g.members.has(x.id));
        reply(gid, m, '곧 도착', 0);
        if (m) setTimeout(() => { g.members.set(m.id, { ...g.members.get(m.id), raid: addHit(g.members.get(m.id).raid, 47, Date.now(), true) }); bump(); }, 1500);
      },
      sos(gid) {
        const g = at(gid);
        const m = g.cast.filter((x) => g.members.has(x.id)).at(-1);
        if (!m) return;
        const now = Date.now();
        const p = position(m, now);
        g.sos[m.id] = { at: now, nickname: m.nickname, lat: p.lat, lng: p.lng };
        pushEvent(g, { type: 'sos', uid: m.id, nickname: m.nickname, at: now });
        bump();
      },
    },
  };
}
