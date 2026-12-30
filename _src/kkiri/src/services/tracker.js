import { UPLOAD } from '../config.js';
import { watchCity } from '../native/regions.js';
import { getBattery } from './batteryService.js';
import { bearing, distanceM } from './geo.js';
import { currentStay, evaluateGeofences } from './geofence.js';
import { cellsBetween } from './hexGrid.js';
import { locationService } from './locationService.js';
import { createMotion } from './motion.js';
import { steady } from './steady.js';

const fenceKey = (uid, gid) => `kkiri.fence.${uid}.${gid}`;
const load = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k)) || {};
  } catch {
    return {};
  }
};
const save = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* 저장 공간이 없어도 추적은 계속 */
  }
};

/**
 * 내 위치 → 이동 상태 → 도착/출발 판정 → 그룹별 저장까지 잇는 곳.
 * 공유가 켜진 그룹마다 따로 저장하므로 그룹끼리 자료가 섞이지 않는다.
 */
export function createTracker({ store, uid, onSelf, onError }) {
  const motion = createMotion();
  const rooms = new Map(); // groupId -> { group, places, fences, stay, cells, unsub }
  let running = false;
  let current = null; // 최근 계산 결과
  let sent = null; // 마지막 업로드
  let lastPoint = null; // 마지막으로 경로에 남긴 점
  let lastFixAt = 0;
  let calm = null; // 멈춰 있는 동안의 평균 자리
  let timer = null;

  async function upload(now) {
    const snap = current;
    sent = { ...snap, at: now };
    const battery = await getBattery();
    const doc = {
      lat: snap.lat,
      lng: snap.lng,
      accuracy: Math.round(snap.accuracy || 0),
      speedKmh: snap.speedKmh,
      status: snap.status,
      heading: snap.heading ?? null,
      ...battery,
      updatedAt: now,
    };
    for (const [gid, room] of rooms) store.writeLocation(gid, uid, { ...doc, place: room.stay }).catch(() => {});
  }

  function maybeUpload(force = false) {
    if (!current || !rooms.size) return;
    const now = Date.now();
    if (!sent || force) {
      addTrackPoint(now);
      upload(now);
      return;
    }
    const elapsed = now - sent.at;
    const moved = distanceM(sent, current);
    const changed = sent.status !== current.status;
    const maxWait = current.status === 'still' ? UPLOAD.stillMaxMs : UPLOAD.movingMaxMs;
    if (changed || (moved >= UPLOAD.minMoveM && elapsed >= (current.status === 'vehicle' ? UPLOAD.vehicleMs : UPLOAD.minIntervalMs)) || elapsed >= maxWait) {
      if (changed || (moved >= UPLOAD.minMoveM && (!lastPoint || now - lastPoint.t >= UPLOAD.trailMs))) addTrackPoint(now);
      upload(now);
    }
  }

  function addTrackPoint(now) {
    const point = { t: now, lat: current.lat, lng: current.lng, v: current.speedKmh, s: current.status };
    const passed = cellsBetween(lastPoint && now - lastPoint.t < 5 * 60_000 ? lastPoint : null, point);
    lastPoint = point;
    for (const [gid, room] of rooms) {
      store.appendTrack(gid, uid, point).catch(() => {});
      const fresh = passed.filter((c) => !room.cells.has(c));
      if (fresh.length) {
        fresh.forEach((c) => room.cells.add(c));
        store.addVisited(gid, uid, fresh).catch(() => {});
      }
    }
  }

  /** 머무는 장소가 바뀐 그룹이 있으면 true */
  function checkPlaces() {
    let changed = false;
    for (const [gid, room] of rooms) {
      if (!room.places || !current) continue;
      const { state, events } = evaluateGeofences(room.fences, room.places, current);
      room.fences = state;
      save(fenceKey(uid, gid), state);
      const stay = currentStay(state, room.places);
      if (stay?.id !== room.stay?.id) changed = true;
      room.stay = stay;
      for (const { type, place } of events) {
        store
          .addEvent(gid, {
            type,
            uid,
            nickname: room.group.nickname,
            placeId: place.id,
            placeName: place.name,
            notify: place.notify,
            at: Date.now(),
          })
          .catch(() => {});
      }
    }
    return changed;
  }

  const cityKey = `kkiri.city.${uid}`;
  let city = load(cityKey);
  /** 다른 도시·나라에 도착했으면 모든 그룹에 알린다 */
  function checkCity() {
    if (!current) return;
    const now = Date.now();
    const before = JSON.stringify(city);
    const w = watchCity(city, current, current.status === 'vehicle', now);
    city = w.state;
    if (JSON.stringify(city) !== before) save(cityKey, city);
    if (w.event) for (const [gid, room] of rooms) store.addEvent(gid, { type: 'city', uid, nickname: room.group.nickname, ...w.event, at: now }).catch(() => {});
  }

  function onFix(fix) {
    // 이미 괜찮은 위치가 있는데 아주 부정확한 값이 들어오면 무시
    if (current && fix.accuracy > 200 && fix.accuracy > (current.accuracy || 0) * 2 && Date.now() - lastFixAt < 120_000) return;
    if (current && fix.accuracy > 100 && distanceM(current, fix) <= fix.accuracy * 2) return; // 그 오차 안에 있으면 옮긴 것이 아니다
    let m = motion.update(fix);
    if (!m) return;
    lastFixAt = Date.now();
    const spot = steady(calm, fix, m.speedKmh);
    calm = spot.state;
    if (!spot.real) m = { speedKmh: 0, status: 'still' };
    // 바라보는 방향: 기기가 주면 그대로, 아니면 움직인 방향으로 계산
    let heading = m.status === 'still' ? null : current?.heading ?? null;
    if (m.status !== 'still') {
      if (Number.isFinite(fix.heading)) heading = Math.round(fix.heading);
      else if (current && distanceM(current, fix) > 4) heading = bearing(current, fix);
    }
    current = { lat: spot.lat, lng: spot.lng, accuracy: spot.accuracy, heading, ...m };
    onSelf(current);
    checkCity();
    maybeUpload(checkPlaces());
  }

  function tick() {
    // 멈춰 있으면 GPS 가 새 값을 안 줄 수 있어, 1분 지나면 정지로 바꾸고 생존 신호를 보낸다
    if (current && current.status !== 'still' && Date.now() - lastFixAt > 60_000) {
      current = { ...current, ...motion.settle() };
      onSelf(current);
      if (checkPlaces()) maybeUpload(true);
    }
    checkCity();
    maybeUpload();
  }

  function sync() {
    if (rooms.size && !running) {
      running = true;
      locationService.start(onFix, onError);
      timer = setInterval(tick, 15_000);
    } else if (!rooms.size && running) {
      running = false;
      locationService.stop();
      clearInterval(timer);
    }
  }

  return {
    /** groups: 내가 들어간 그룹 목록. sharing 이 켜진 곳에만 위치를 보낸다 */
    setGroups(groups) {
      const on = new Map(groups.filter((g) => g.sharing).map((g) => [g.id, g]));
      for (const [gid, room] of rooms) {
        if (!on.has(gid)) {
          room.unsub();
          rooms.delete(gid);
        }
      }
      let added = false;
      for (const [gid, group] of on) {
        const existing = rooms.get(gid);
        if (existing) {
          existing.group = group;
          continue;
        }
        const room = { group, places: null, fences: load(fenceKey(uid, gid)), stay: null, cells: new Set(), unsub: () => {} };
        rooms.set(gid, room);
        room.unsub = store.subscribePlaces(gid, (places) => {
          room.places = places;
          if (checkPlaces()) maybeUpload(true);
        }, () => {});
        added = true;
      }
      sync();
      if (added) maybeUpload(true);
    },
    /** 이력을 지운 뒤 다녀온 칸을 다시 칠할 수 있게 */
    forgetVisited(gid) {
      rooms.get(gid)?.cells.clear();
      lastPoint = null;
    },
    retry() {
      if (running) locationService.start(onFix, onError);
    },
    destroy() {
      for (const room of rooms.values()) room.unsub();
      rooms.clear();
      sync();
    },
  };
}
