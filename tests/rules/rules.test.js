// 보안 규칙 테스트. 자바(JDK 21 이상)가 깔린 컴퓨터에서 `npm run test:rules` 로 실행한다.
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, getDocs, collection, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, it } from 'vitest';

let env;
const db = (uid) => env.authenticatedContext(uid).firestore();
const member = (code) => ({ nickname: '가족', emoji: '🧑', color: '#0E5A60', sharing: true, inviteCode: code, joinedAt: 1 });
const create = (uid, g, code) => {
  const d = db(uid);
  const b = writeBatch(d);
  b.set(doc(d, 'groups', g), { name: g, ownerUid: uid, inviteCode: code, createdAt: 1 });
  b.set(doc(d, 'inviteCodes', code), { groupId: g, groupName: g });
  b.set(doc(d, 'groups', g, 'members', uid), member(code));
  return b.commit();
};

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-kkiri', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await assertSucceeds(create('dad', 'home', 'ABC234'));
  await assertSucceeds(create('other', 'friends', 'XYZ789'));
});

it('맞는 코드로만 입장하고, 입장한 뒤에만 읽을 수 있다', async () => {
  const mom = db('mom');
  await assertFails(getDoc(doc(mom, 'groups/home')));
  await assertFails(getDocs(collection(mom, 'groups/home/locations')));
  await assertFails(setDoc(doc(mom, 'groups/home/members/mom'), member('WRONG2')));
  await assertSucceeds(getDoc(doc(mom, 'inviteCodes/ABC234')));
  await assertFails(getDocs(collection(mom, 'inviteCodes')));
  await assertSucceeds(setDoc(doc(mom, 'groups/home/members/mom'), member('ABC234')));
  await assertSucceeds(getDocs(collection(mom, 'groups/home/locations')));
});
it('다른 그룹 자료는 읽지도 쓰지도 못한다', async () => {
  const d = db('other');
  for (const c of ['members', 'locations', 'places', 'events', 'tracks', 'memories', 'visited', 'sos']) await assertFails(getDocs(collection(d, 'groups/home', c)));
  await assertFails(setDoc(doc(d, 'groups/home/locations/other'), { lat: 1, lng: 1 }));
});
it('남의 위치나 기록은 대신 쓸 수 없다', async () => {
  const mom = db('mom');
  await setDoc(doc(mom, 'groups/home/members/mom'), member('ABC234'));
  await assertFails(setDoc(doc(mom, 'groups/home/locations/dad'), { lat: 1, lng: 1 }));
  await assertFails(setDoc(doc(mom, 'groups/home/events/e'), { uid: 'dad', type: 'arrive' }));
  await assertSucceeds(setDoc(doc(mom, 'groups/home/tracks/t'), { uid: 'mom', points: [] }, { merge: true }));
  await assertFails(updateDoc(doc(mom, 'groups/home'), { name: 'x' }));
});
it('내보낸 사람은 코드를 바꾼 뒤 다시 들어오지 못한다', async () => {
  const mom = db('mom');
  await setDoc(doc(mom, 'groups/home/members/mom'), member('ABC234'));
  const dad = db('dad');
  await assertSucceeds(deleteDoc(doc(dad, 'groups/home/members/mom')));
  const b = writeBatch(dad);
  b.delete(doc(dad, 'inviteCodes/ABC234'));
  b.update(doc(dad, 'groups/home'), { inviteCode: 'NEW234' });
  b.set(doc(dad, 'inviteCodes/NEW234'), { groupId: 'home', groupName: 'home' });
  await assertSucceeds(b.commit());
  await assertFails(setDoc(doc(mom, 'groups/home/members/mom'), member('ABC234')));
  await assertFails(getDocs(collection(mom, 'groups/home/locations')));
});

it('도착 전 기록과 나만의 장소 알림 설정을 저장할 수 있다', async () => {
  const dad = db('dad');
  await assertSucceeds(setDoc(doc(dad, 'groups/home/events/n1'), { type: 'msg', kind: 'near', uid: 'dad', nickname: '아빠', placeId: 'p', placeName: '가'.repeat(20), text: `${'가'.repeat(20)} 곧 도착`, notify: true, at: 1 }));
  await assertSucceeds(setDoc(doc(dad, 'users/dad/groups/home'), { name: 'home' }));
  await assertSucceeds(updateDoc(doc(dad, 'users/dad/groups/home'), { 'alerts.p': { on: true, who: { mom: 'ni' } } }));
  await assertFails(getDoc(doc(db('other'), 'users/dad/groups/home')));
});
