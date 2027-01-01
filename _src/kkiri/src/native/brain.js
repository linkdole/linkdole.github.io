/**
 * 아이폰·안드로이드 앱이 닫혀 있을 때 위치를 판단하는 '머리'.
 * 웹 화면 없이 네이티브 안에서 혼자 돌아야 하므로 화면·저장소·시계에 기대지 않는 순수 함수다.
 * 네이티브는 새 위치가 올 때마다 kkiriBrain() 을 부르고, 돌려받은 commits 를 Firestore 로 보내기만 한다.
 * (npm run build:brain 으로 native/tracker 안에 넣는다)
 *
 * 입력 { config, state, fix, battery, charging, now, foreground, force }
 *   config.rooms: [{ gid, nickname, places: [{ id, name, lat, lng, radius, notify }] }]  공유를 켠 그룹만
 * 출력 { state, mode: 'active' | 'rest', commits: [{ gid, kind, writes }] }
 *   wake: 쉬다가 자리를 벗어났다고 폰이 알려 온 경우, foreground: 앱 화면이 열려 있음, force: 바로 한 번 올리기
 *   mode 가 rest 면 GPS 를 끄고, 이 자리에서 벗어날 때 깨어나게 해 두면 된다
 */
import { UPLOAD } from '../config.js';
import { bearing, distanceM } from '../services/geo.js';
import { currentStay, evaluateGeofences } from '../services/geofence.js';
import { cellsBetween } from '../services/hexGrid.js';
import { createMotion } from '../services/motion.js';
import { steady } from '../services/steady.js';
import { packNear } from '../services/packNear.js';
import { watchCity } from './regions.js';
import { dayKey, hourStart } from '../services/time.js';

const REST_AFTER_MS = 3 * 60_000; // 이만큼 제자리면 쉰다
const WAIT_MS = 15 * 60_000; // 등록한 장소가 아니면 누구를 기다리는 중일 수 있다. 쉬면 차에 타고 떠나도 한참 뒤에야 깨므로 더 깨어 있는다
const LOW = 20; // 배터리가 이보다 적으면 그냥 쉰다
const HOLD_M = 40; // 이 안에서 움직인 것은 제자리로 본다
const REST_BEAT_MS = 10 * 60_000; // 쉬는 동안의 생존 신호 (안드로이드만. 아이폰은 쉴 때 앱도 잔다)
const BACK_MIN_MS = 20_000; // 화면이 꺼져 있을 때 업로드 최소 간격
const CELLS_KEEP = 400;

/* Firestore REST 형식 */
function value(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Math.floor(v) === v ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(value) } };
  return { mapValue: { fields: fields(v) } };
}
function fields(o) {
  const out = {};
  Object.keys(o).forEach((k) => { out[k] = value(o[k]); });
  return out;
}

export function brain(input) {
  const { config, fix, now } = input;
  const st = input.state || {};
  const motion = createMotion(st.motion);
  const commits = [];
  let current = st.current || null;
  let lastFixAt = st.lastFixAt || 0;
  let anchor = st.anchor || null; // 제자리 판정 기준점
  let sent = st.sent || null;
  let lastPoint = st.lastPoint || null;
  let city = st.city || null;
  let calm = st.calm || null; // 멈춰 있는 동안의 평균 자리
  const rooms = {};
  config.rooms.forEach((r) => { rooms[r.gid] = (st.rooms && st.rooms[r.gid]) || { fences: {}, stay: null, cells: [], isNew: true }; });

  const base = `projects/${config.projectId}/databases/(default)/documents/groups/`;
  const set = (gid, path, data) => ({ update: { name: `${base}${gid}/${path}`, fields: fields(data) } });
  const append = (gid, path, data, field, items) => ({
    update: { name: `${base}${gid}/${path}`, fields: fields(data) },
    updateMask: { fieldPaths: Object.keys(data) },
    updateTransforms: [{ fieldPath: field, appendMissingElements: { values: items.map(value) } }],
  });

  // 1) 새 위치 반영
  let usable = Boolean(fix);
  // 쉬다가 자리를 벗어났다는 신호: 3분 동안 다시 GPS 로 살핀다
  if (input.wake && anchor) anchor = { ...anchor, at: now };
  // 쉬는 동안 오는 대강의 위치(기지국·와이파이)는 오차 안이면 제자리로 본다
  if (fix && current && sent && sent.rest && !input.wake && fix.accuracy > 60 && distanceM(current, fix) <= fix.accuracy + HOLD_M) usable = false;
  if (fix && current && fix.accuracy > 200 && fix.accuracy > (current.accuracy || 0) * 2 && now - lastFixAt < 120_000) usable = false;
  // 지하·건물 안에서 오는 아주 대강의 위치: 그 오차 안에 내가 있으면 옮긴 것이 아니다
  if (fix && current && fix.accuracy > 100 && distanceM(current, fix) <= fix.accuracy * 2) usable = false;
  // 방금 받은 것보다 앞선 때의 값이 늦게 도착하면 되돌아가지 않는다
  const before = st.motion && st.motion.prev;
  if (fix && before && before.time > fix.time && before.time - fix.time < 120_000) usable = false;
  let settled = false;
  if (usable) {
    let m = motion.update(fix);
    if (m) {
      lastFixAt = now;
      const spot = steady(calm, fix, m.speedKmh);
      calm = spot.state;
      if (!spot.real) m = { speedKmh: 0, status: 'still' };
      let heading = m.status === 'still' ? null : (current && current.heading !== undefined ? current.heading : null);
      if (m.status !== 'still') {
        if (typeof fix.heading === 'number' && fix.heading >= 0) heading = Math.round(fix.heading);
        else if (current && distanceM(current, fix) > 4) heading = bearing(current, fix);
      }
      current = { lat: spot.lat, lng: spot.lng, accuracy: spot.accuracy, heading, speedKmh: m.speedKmh, status: m.status };
    } else usable = false;
  } else if (current && current.status !== 'still' && now - lastFixAt > 60_000) {
    const m = motion.settle();
    current = { ...current, ...m, heading: null };
    settled = true; // 멈추면 새 위치가 안 오는 폰(안드로이드)도 차에서 내린 것을 알아챈다
  }

  // 2) 제자리인지
  if (current) {
    const reach = Math.max(HOLD_M, Math.min(100, current.accuracy || 0));
    if (!anchor || current.status === 'vehicle' || distanceM(anchor, current) > reach) anchor = { lat: current.lat, lng: current.lng, at: now };
  }

  // 3) 도착·출발
  let placeChanged = false;
  if (current) {
    config.rooms.forEach((r) => {
      const room = rooms[r.gid];
      const sinceBefore = room.stay && room.stay.since;
      // 새 위치가 없으면 '나감 2번 확인' 이 헛돌지 않게 판정하지 않는다
      if (!usable && !settled && !room.isNew) return;
      const { state, events } = evaluateGeofences(room.fences, r.places, current, now);
      room.fences = state;
      const stay = currentStay(state, r.places);
      if ((stay && stay.id) !== (room.stay && room.stay.id) || (stay && stay.since) !== sinceBefore) placeChanged = true;
      room.stay = stay;
      events.forEach(({ type, place }) => {
        commits.push({
          gid: r.gid,
          kind: 'event',
          writes: [set(r.gid, `events/${config.uid}_${place.id}_${now}`, packNear({
            type, uid: config.uid, nickname: r.nickname, placeId: place.id, placeName: place.name, notify: Boolean(place.notify), at: now,
          }))],
        });
      });
    });
  }

  const waiting = !config.rooms.some((r) => rooms[r.gid].stay) && (input.charging || input.battery === undefined || input.battery === null || input.battery > LOW);
  const rest = Boolean(anchor && !input.foreground && now - anchor.at >= (waiting && !(sent && sent.rest) ? WAIT_MS : REST_AFTER_MS));

  // 다른 도시·나라에 도착했는지. 새 위치가 없어도 '3분 머묾'은 채워진다
  if (current) {
    const w = watchCity(city, current, current.status === 'vehicle', now);
    city = w.state;
    if (w.event) {
      config.rooms.forEach((r) => {
        commits.push({ gid: r.gid, kind: 'event', writes: [set(r.gid, `events/${config.uid}_city_${now}`, packNear({ type: 'city', uid: config.uid, nickname: r.nickname, ...w.event, at: now }))] });
      });
    }
  }

  // 4) 올릴 때인지
  const fresh = config.rooms.some((r) => rooms[r.gid].isNew);
  if (current && config.rooms.length) {
    const moved = sent ? distanceM(sent, current) : Infinity;
    const elapsed = sent ? now - sent.at : Infinity;
    const changed = !sent || sent.status !== current.status || sent.rest !== rest;
    const drive = current.status === 'vehicle';
    const gap = input.foreground ? (drive ? UPLOAD.vehicleMs : UPLOAD.minIntervalMs) : drive ? UPLOAD.vehicleBackMs : BACK_MIN_MS;
    const maxWait = rest ? REST_BEAT_MS : current.status === 'still' ? UPLOAD.stillMaxMs : UPLOAD.movingMaxMs;
    if (fresh || input.force || placeChanged || changed || (moved >= UPLOAD.minMoveM && elapsed >= gap) || elapsed >= maxWait) {
      const walked = !sent || sent.status !== current.status || (moved >= UPLOAD.minMoveM && (!lastPoint || now - lastPoint.t >= UPLOAD.trailMs));
      let point = null;
      let passed = [];
      if (walked) {
        point = { t: now, lat: current.lat, lng: current.lng, v: current.speedKmh, s: current.status };
        passed = cellsBetween(lastPoint && now - lastPoint.t < 5 * 60_000 ? lastPoint : null, point);
        lastPoint = point;
      }
      config.rooms.forEach((r) => {
        const room = rooms[r.gid];
        const writes = [set(r.gid, `locations/${config.uid}`, {
          lat: current.lat, lng: current.lng, accuracy: Math.round(current.accuracy || 0), speedKmh: current.speedKmh, status: current.status,
          heading: current.heading === undefined ? null : current.heading, battery: input.battery === undefined ? null : input.battery,
          charging: input.charging === undefined ? null : input.charging, updatedAt: now, place: room.stay, rest,
        })];
        commits.push({ gid: r.gid, kind: 'location', writes });
        if (point) {
          const day = dayKey(now);
          const hour = hourStart(now);
          const hh = `0${new Date(hour).getHours()}`.slice(-2);
          const trail = [append(r.gid, `tracks/${config.uid}_${day}_${hh}`, { uid: config.uid, day, hour }, 'points', [point])];
          const cells = passed.filter((c) => room.cells.indexOf(c) < 0);
          if (cells.length) {
            room.cells = room.cells.concat(cells).slice(-CELLS_KEEP);
            trail.push({
              transform: { document: `${base}${r.gid}/visited/${config.uid}`, fieldTransforms: [{ fieldPath: 'cells', appendMissingElements: { values: cells.map(value) } }] },
            });
          }
          commits.push({ gid: r.gid, kind: 'trail', writes: trail });
        }
        room.isNew = false;
      });
      sent = { lat: current.lat, lng: current.lng, status: current.status, rest, at: now };
    }
  }

  return { state: { motion: motion.save(), current, lastFixAt, anchor, sent, lastPoint, city, calm, rooms }, mode: rest ? 'rest' : 'active', commits };
}

/** 네이티브가 부르는 입구: 글자(JSON)로 주고받는다 */
globalThis.kkiriBrain = (json) => JSON.stringify(brain(JSON.parse(json)));

/**
 * Firestore 가 준 장소 목록(글자) → 판단에 쓰는 places. 못 읽으면 'null'.
 * 앱을 닫아 둔 동안 다른 가족이 새로 넣은 장소를 네이티브가 스스로 받아 올 때 쓴다. 화면이 넘겨주는 것(bridge.js)과 모양·순서가 같아야 한다
 */
export function placesFrom(reply) {
  if (!reply || reply.error || reply.nextPageToken) return null;
  const one = (v) => (!v ? undefined : v.stringValue !== undefined ? v.stringValue : v.booleanValue !== undefined ? v.booleanValue : Number(v.doubleValue !== undefined ? v.doubleValue : v.integerValue));
  return (reply.documents || []).map((d) => {
    const f = d.fields || {};
    return { at: one(f.createdAt) || 0, place: { id: d.name.split('/').pop(), name: one(f.name), lat: one(f.lat), lng: one(f.lng), radius: one(f.radius), notify: Boolean(one(f.notify)) } };
  }).filter((x) => typeof x.place.name === 'string' && isFinite(x.place.lat) && isFinite(x.place.lng) && x.place.radius > 0)
    .sort((a, b) => a.at - b.at).map((x) => x.place);
}
globalThis.kkiriPlaces = (text) => JSON.stringify(placesFrom(JSON.parse(text)));
