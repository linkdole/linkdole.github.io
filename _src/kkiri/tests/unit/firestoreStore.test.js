// 서버 없이 Firestore SDK 의 로컬 캐시만으로 저장·조회 코드와 쿼리가 맞는지 확인한다.
import { initializeApp } from 'firebase/app';
import { collection, disableNetwork, getDocsFromCache, getFirestore } from 'firebase/firestore';
import { beforeAll, expect, it, vi } from 'vitest';

const db = getFirestore(initializeApp({ projectId: 'demo-kkiri', apiKey: 'x' }));
vi.mock('../../src/firebase.js', () => ({ getFirebase: () => ({ db, auth: { currentUser: { uid: 'me' } } }), isFirebaseConfigured: true }));

let store;
beforeAll(async () => {
  await disableNetwork(db);
  store = (await import('../../src/services/store/firestoreStore.js')).createFirestoreStore();
});
const until = (subscribe, ok) => new Promise((resolve, reject) => {
  const off = subscribe((v) => { if (ok(v)) { setTimeout(() => off?.()); resolve(v); } }, reject);
});

it('경로는 1시간 문서 1개에 쌓이고 그룹끼리 섞이지 않는다', async () => {
  const base = new Date(2026, 0, 5, 9, 58).getTime();
  const p = (min) => ({ t: base + min * 60_000, lat: 33.5, lng: 126.5, v: 4, s: 'walk' });
  [p(0), p(1), p(3)].forEach((x) => store.appendTrack('A', 'me', x)); // 9시 문서 2점, 10시 문서 1점
  store.appendTrack('A', 'mom', p(2));
  store.appendTrack('B', 'me', p(1));

  const mine = await until((cb, e) => store.subscribeDayTrack('A', 'me', '20260105', cb, e), (v) => v.length === 3);
  expect(mine.map((x) => x.t)).toEqual([p(0).t, p(1).t, p(3).t]);
  const docs = await getDocsFromCache(collection(db, 'groups', 'A', 'tracks'));
  expect(docs.docs.map((d) => d.id).sort()).toEqual(['me_20260105_09', 'me_20260105_10', 'mom_20260105_10']);
  const other = await until((cb, e) => store.subscribeDayTrack('B', 'me', '20260105', cb, e), (v) => v.length);
  expect(other).toHaveLength(1);
});

it('도착·출발 기록은 날짜 범위로, 최신순으로 읽는다', async () => {
  const ev = (at) => ({ type: 'arrive', uid: 'me', nickname: '나', placeId: 'p', placeName: '집', notify: true, at });
  [100, 300, 200, 900].forEach((at) => store.addEvent('A', ev(at)));
  const list = await until((cb, e) => store.subscribeEvents('A', { from: 100, to: 900 }, cb, e), (v) => v.length === 3);
  expect(list.map((e) => e.at)).toEqual([300, 200, 100]);
});

it('장소는 개수 제한 없이 등록되고 수정된다', async () => {
  for (let i = 0; i < 60; i++) store.savePlace('A', { name: `장소${i}`, kind: 'etc', lat: 33.5, lng: 126.5, radius: 100, notify: true });
  const list = await until((cb, e) => store.subscribePlaces('A', cb, e), (v) => v.length === 60);
  store.savePlace('A', { id: list[0].id, name: '집', kind: 'home', lat: 33.5, lng: 126.5, radius: 300, notify: false });
  const next = await until((cb, e) => store.subscribePlaces('A', cb, e), (v) => v.some((x) => x.radius === 300));
  expect(next).toHaveLength(60);
});

it('위치는 한 사람당 문서 1개로 덮어쓴다', async () => {
  store.writeLocation('A', 'me', { lat: 1, lng: 1, updatedAt: 1 });
  store.writeLocation('A', 'me', { lat: 2, lng: 2, updatedAt: 2 });
  const loc = await until((cb, e) => store.subscribeLocations('A', cb, e), (v) => v.me?.lat === 2);
  expect(Object.keys(loc)).toEqual(['me']);
});

it('다녀온 칸은 합쳐지고, 추억은 최신순·장소별로 읽으며 대표 사진이 바뀐다', async () => {
  store.addVisited('A', 'me', ['1,1', '1,2']);
  store.addVisited('A', 'me', ['1,2', '1,3']);
  const v = await until((cb, e) => store.subscribeVisited('A', cb, e), (x) => x.me?.length === 3);
  expect(v.me).toEqual(['1,1', '1,2', '1,3']);
  store.savePlace('C', { name: '집', kind: 'home', lat: 33.5, lng: 126.5, radius: 100, notify: true });
  const [home] = await until((cb, e) => store.subscribePlaces('C', cb, e), (x) => x.length === 1);
  const mem = (at, placeId, thumb) => ({ placeId, placeName: '집', uid: 'me', nickname: '나', photo: null, thumb, emoji: null, memo: `${at}`, at });
  store.addMemory('C', mem(1, home.id, 't1'));
  store.addMemory('C', mem(3, home.id, null));
  store.addMemory('C', mem(2, home.id, null));
  const album = await until((cb, e) => store.subscribeAlbum('C', 2, cb, e), (x) => x.length === 2 && x[0].at === 3);
  expect(album.map((m) => m.at)).toEqual([3, 2]);
  const own = await until((cb, e) => store.subscribePlaceMemories('C', home.id, cb, e), (x) => x.length === 3);
  expect(own.map((m) => m.at)).toEqual([3, 2, 1]);
  await until((cb, e) => store.subscribePlaces('C', cb, e), (x) => x[0].cover === 't1');
});

it('SOS 는 보내고, 위치를 덧붙이고, 해제할 수 있다', async () => {
  store.sendSos('C', 'me', { at: 1, nickname: '나', lat: null, lng: null });
  store.updateSos('C', 'me', { lat: 5, lng: 6 });
  const [sos] = await until((cb, e) => store.subscribeSos('C', cb, e), (x) => x[0]?.lat === 5);
  expect(sos).toMatchObject({ id: 'me', at: 1, lng: 6 });
  store.clearSos('C', 'me');
  await until((cb, e) => store.subscribeSos('C', cb, e), (x) => x.length === 0);
});
