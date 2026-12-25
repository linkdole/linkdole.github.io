import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { TRACK_KEEP_DAYS } from '../../config.js';
import { getFirebase } from '../../firebase.js';
import { dayKey, hourStart } from '../time.js';
import { makeInviteCode } from '../inviteCode.js';

/*
  users/{uid}/groups/{groupId}        내가 들어간 그룹 목록 (전환 메뉴용)
  inviteCodes/{code}                  코드 → groupId
  groups/{groupId}                    이름, 방장, 초대 코드
  groups/{groupId}/members/{uid}      닉네임, 색, 이모지, 공유 여부
  groups/{groupId}/locations/{uid}    현재 위치
  groups/{groupId}/places/{id}        등록 장소 (개수 제한 없음)
  groups/{groupId}/events/{id}        도착·출발 기록
  groups/{groupId}/tracks/{uid_날짜_시}  이동 경로 (1시간에 문서 1개 → 읽기 횟수 절약)
*/
export function createFirestoreStore() {
  const { auth, db } = getFirebase();
  const groupRef = (g) => doc(db, 'groups', g);
  const sub = (g, name, id) => (id ? doc(db, 'groups', g, name, id) : collection(db, 'groups', g, name));
  const mine = (uid, g) => doc(db, 'users', uid, 'groups', g);
  const rows = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const me = () => auth.currentUser.uid;

  async function removeAll(q) {
    const snap = await getDocs(q);
    for (let i = 0; i < snap.docs.length; i += 400) {
      const batch = writeBatch(db);
      snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
  const tracksOf = (g, uid) => query(sub(g, 'tracks'), where('uid', '==', uid));

  async function freeCode() {
    for (let i = 0; i < 5; i++) {
      const code = makeInviteCode();
      if (!(await getDoc(doc(db, 'inviteCodes', code))).exists()) return code;
    }
    throw new Error('초대 코드를 만들지 못했습니다. 다시 눌러 주세요.');
  }

  return {
    isDemo: false,

    async signIn() {
      const user = await new Promise((resolve, reject) => {
        const off = onAuthStateChanged(auth, (u) => { off(); resolve(u); }, reject);
      });
      return user ? user.uid : (await signInAnonymously(auth)).user.uid;
    },

    subscribeMyGroups(uid, cb, onError) {
      return onSnapshot(collection(db, 'users', uid, 'groups'), (s) => {
        cb(rows(s).sort((a, b) => a.joinedAt - b.joinedAt));
      }, onError);
    },

    async createGroup(uid, name, profile) {
      const id = doc(collection(db, 'groups')).id;
      const code = await freeCode();
      const now = Date.now();
      const batch = writeBatch(db);
      batch.set(groupRef(id), { name, ownerUid: uid, inviteCode: code, createdAt: now });
      batch.set(doc(db, 'inviteCodes', code), { groupId: id, groupName: name });
      batch.set(sub(id, 'members', uid), { ...profile, sharing: true, inviteCode: code, joinedAt: now });
      await batch.commit();
      // 목록은 입장이 확정된 뒤에 쓴다 (먼저 쓰면 권한이 생기기 전에 화면이 읽으려 한다)
      await setDoc(mine(uid, id), { name, ...profile, sharing: true, joinedAt: now });
      return id;
    },

    async findGroup(code) {
      const snap = await getDoc(doc(db, 'inviteCodes', code));
      return snap.exists() ? { groupId: snap.data().groupId, name: snap.data().groupName } : null;
    },

    async joinGroup(uid, code, profile) {
      const found = await this.findGroup(code);
      if (!found) throw new Error('이 코드로 된 그룹이 없습니다. 코드를 다시 확인해 주세요.');
      const now = Date.now();
      await setDoc(sub(found.groupId, 'members', uid), { ...profile, sharing: true, inviteCode: code, joinedAt: now });
      await setDoc(mine(uid, found.groupId), { name: found.name, ...profile, sharing: true, joinedAt: now });
      return found.groupId;
    },

    async leaveGroup(uid, gid) {
      const [group, members] = await Promise.all([getDoc(groupRef(gid)), getDocs(sub(gid, 'members'))]);
      const others = members.docs.filter((d) => d.id !== uid).sort((a, b) => a.data().joinedAt - b.data().joinedAt);
      await deleteDoc(sub(gid, 'locations', uid));
      await removeAll(tracksOf(gid, uid));
      if (!others.length) {
        // 마지막 사람이면 방 자료를 모두 지운다
        for (const name of ['locations', 'places', 'events', 'tracks']) await removeAll(query(sub(gid, name)));
        const batch = writeBatch(db);
        batch.delete(doc(db, 'inviteCodes', group.data().inviteCode));
        batch.delete(groupRef(gid));
        batch.delete(sub(gid, 'members', uid));
        await batch.commit();
      } else {
        await removeAll(query(sub(gid, 'events'), where('uid', '==', uid)));
        if (group.data().ownerUid === uid) await updateDoc(groupRef(gid), { ownerUid: others[0].id });
        await deleteDoc(sub(gid, 'members', uid));
      }
      await deleteDoc(mine(uid, gid));
    },

    forgetGroup: (uid, gid) => deleteDoc(mine(uid, gid)),

    async removeMember(gid, uid) {
      await deleteDoc(sub(gid, 'members', uid)); // 먼저 권한부터 끊는다
      await this.renewCode(gid); // 예전 코드로 다시 들어오지 못하게
      await deleteDoc(sub(gid, 'locations', uid));
      await removeAll(tracksOf(gid, uid));
    },

    async renameGroup(gid, name) {
      const code = (await getDoc(groupRef(gid))).data().inviteCode;
      const batch = writeBatch(db);
      batch.update(groupRef(gid), { name });
      batch.update(doc(db, 'inviteCodes', code), { groupName: name });
      batch.update(mine(me(), gid), { name });
      await batch.commit();
    },

    async renewCode(gid) {
      const g = (await getDoc(groupRef(gid))).data();
      const code = await freeCode();
      const batch = writeBatch(db);
      batch.delete(doc(db, 'inviteCodes', g.inviteCode));
      batch.update(groupRef(gid), { inviteCode: code });
      batch.set(doc(db, 'inviteCodes', code), { groupId: gid, groupName: g.name });
      await batch.commit();
      return code;
    },

    async updateProfile(uid, gid, patch) {
      const batch = writeBatch(db);
      batch.update(sub(gid, 'members', uid), patch);
      batch.update(mine(uid, gid), patch);
      await batch.commit();
    },
    syncGroupName: (uid, gid, name) => updateDoc(mine(uid, gid), { name }),

    async setSharing(uid, gid, sharing) {
      await this.updateProfile(uid, gid, { sharing });
      if (!sharing) await deleteDoc(sub(gid, 'locations', uid));
    },

    subscribeGroup: (gid, cb, onError) => onSnapshot(groupRef(gid), (s) => s.exists() && cb({ id: gid, ...s.data() }), onError),
    subscribeMembers: (gid, cb, onError) =>
      onSnapshot(sub(gid, 'members'), (s) => cb(rows(s).sort((a, b) => a.joinedAt - b.joinedAt)), onError),
    subscribeLocations: (gid, cb, onError) =>
      onSnapshot(sub(gid, 'locations'), (s) => cb(Object.fromEntries(s.docs.map((d) => [d.id, d.data()]))), onError),
    subscribePlaces: (gid, cb, onError) =>
      onSnapshot(sub(gid, 'places'), (s) => cb(rows(s).sort((a, b) => a.createdAt - b.createdAt)), onError),
    subscribeEvents(gid, { from, to }, cb, onError) {
      const range = [where('at', '>=', from)];
      if (to) range.push(where('at', '<', to));
      return onSnapshot(query(sub(gid, 'events'), ...range, orderBy('at', 'desc'), limit(300)), (s) => cb(rows(s)), onError);
    },

    savePlace(gid, { id, ...data }) {
      return id ? updateDoc(sub(gid, 'places', id), data) : setDoc(doc(sub(gid, 'places')), { ...data, createdAt: Date.now() });
    },
    deletePlace: (gid, id) => deleteDoc(sub(gid, 'places', id)),

    writeLocation: (gid, uid, data) => setDoc(sub(gid, 'locations', uid), data),
    addEvent: (gid, ev) => setDoc(sub(gid, 'events', `${ev.uid}_${ev.placeId}_${ev.at}`), ev),

    appendTrack(gid, uid, point) {
      const day = dayKey(point.t);
      const hour = hourStart(point.t);
      const hh = String(new Date(hour).getHours()).padStart(2, '0');
      return setDoc(
        sub(gid, 'tracks', `${uid}_${day}_${hh}`),
        { uid, day, hour, points: arrayUnion(point) },
        { merge: true },
      );
    },
    /** 모든 멤버의 최근 경로 → { uid: [점...] } */
    subscribeRecentTracks(gid, from, cb, onError) {
      return onSnapshot(query(sub(gid, 'tracks'), where('hour', '>=', hourStart(from))), (s) => {
        const byUid = {};
        s.docs.forEach((d) => (byUid[d.data().uid] ||= []).push(...d.data().points));
        for (const k of Object.keys(byUid)) byUid[k] = byUid[k].filter((p) => p.t >= from).sort((a, b) => a.t - b.t);
        cb(byUid);
      }, onError);
    },
    subscribeDayTrack(gid, uid, day, cb, onError) {
      return onSnapshot(query(sub(gid, 'tracks'), where('uid', '==', uid), where('day', '==', day)), (s) => {
        cb(s.docs.flatMap((d) => d.data().points).sort((a, b) => a.t - b.t));
      }, onError);
    },
    async clearMyHistory(uid, gid) {
      await removeAll(tracksOf(gid, uid));
      await removeAll(query(sub(gid, 'events'), where('uid', '==', uid)));
    },
    /** 보관 기간이 지난 내 경로 정리 */
    pruneTracks(uid, gid) {
      const cutoff = dayKey(Date.now() - TRACK_KEEP_DAYS * 86400_000);
      return removeAll(
        query(sub(gid, 'tracks'), where(documentId(), '>=', `${uid}_`), where(documentId(), '<', `${uid}_${cutoff}`)),
      );
    },
  };
}
