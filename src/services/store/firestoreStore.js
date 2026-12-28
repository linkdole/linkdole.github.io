import { deleteUser, signOut, onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  deleteField,
  documentId,
  getCountFromServer,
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
import { SERVER_URL, TRACK_KEEP_DAYS } from '../../config.js';
import { getFirebase } from '../../firebase.js';
import { dayKey, hourStart } from '../time.js';
import { makeInviteCode } from '../inviteCode.js';
import { packNear, unpack } from '../packNear.js';

/*
  users/{uid}/groups/{groupId}        내가 들어간 그룹 목록 (전환 메뉴용)
  inviteCodes/{code}                  코드 → groupId
  groups/{groupId}                    이름, 방장, 초대 코드
  groups/{groupId}/members/{uid}      닉네임, 색, 이모지, 공유 여부
  groups/{groupId}/locations/{uid}    현재 위치
  groups/{groupId}/places/{id}        등록 장소 (개수 제한 없음)
  groups/{groupId}/events/{id}        도착·출발·한마디·SOS 기록
  groups/{groupId}/memories/{id}      장소 추억 (사진 또는 이모지 + 메모)
  groups/{groupId}/visited/{uid}      다녀온 동네 칸(cells), 잔 곳(nights)
  groups/{groupId}/sos/{uid}          진행 중인 SOS (해제하면 삭제)
  groups/{groupId}/tracks/{uid_날짜_시}  이동 경로 (1시간에 문서 1개 → 읽기 횟수 절약)
*/
export function createFirestoreStore() {
  const { auth, db } = getFirebase();
  const groupRef = (g) => doc(db, 'groups', g);
  const sub = (g, name, id) => (id ? doc(db, 'groups', g, name, id) : collection(db, 'groups', g, name));
  const mine = (uid, g) => doc(db, 'users', uid, 'groups', g);
  const rows = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  // 보안 규칙이 받는 종류가 정해져 있어 '곧 도착'·'도시 도착'은 한마디(msg)에 표시를 달아 저장하고, 읽을 때 되돌린다
  const eventRows = (snap) => rows(snap).map(unpack);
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

    /** 앱이 닫혀 있을 때 네이티브가 내 이름으로 저장하는 데 쓴다 */
    credentials() {
      const { apiKey, projectId } = auth.app.options;
      return { apiKey, projectId, server: SERVER_URL, refreshToken: auth.currentUser.refreshToken };
    },

    /** 알림 서버 부르기. 내 로그인으로 확인받는다 */
    async callServer(path, body) {
      const res = await fetch(`${SERVER_URL}${path}`, { method: 'POST', keepalive: true, headers: { authorization: `Bearer ${await auth.currentUser.getIdToken()}` }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error(`server ${res.status}`);
      return res.json();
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
      for (const name of ['locations', 'visited', 'sos']) await deleteDoc(sub(gid, name, uid));
      await removeAll(tracksOf(gid, uid));
      if (!others.length) {
        // 마지막 사람이면 방 자료를 모두 지운다
        for (const name of ['locations', 'places', 'events', 'tracks', 'memories', 'visited', 'sos']) await removeAll(query(sub(gid, name)));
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

    /** 탈퇴: 내가 남긴 것을 모든 그룹에서 지우고 나간 뒤, 로그인 번호까지 없앤다 */
    async deleteMe(uid, gids) {
      for (const gid of gids) {
        for (const m of rows(await getDocs(query(sub(gid, 'memories'), where('uid', '==', uid))))) await this.deleteMemory(gid, m);
        await this.leaveGroup(uid, gid);
      }
      await new Promise((r) => { setTimeout(r, 800); }); // 네이티브 추적이 멈출 틈
      await deleteUser(auth.currentUser).catch(() => signOut(auth)); // 오래된 로그인이라 거절되면 이 폰에서만이라도 끊는다
    },

    forgetGroup: (uid, gid) => deleteDoc(mine(uid, gid)),

    async removeMember(gid, uid, { newCode = false } = {}) {
      await deleteDoc(sub(gid, 'members', uid)); // 먼저 권한부터 끊는다
      if (newCode) await this.renewCode(gid); // 예전 코드로 다시 들어오지 못하게. 이미 보낸 초대장도 못 쓰게 되므로 고른 때만
      for (const name of ['locations', 'visited', 'sos']) await deleteDoc(sub(gid, name, uid));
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

    /** 이 장소에서 내가 받을 알림. 나만 읽고 쓰는 문서에 둔다 */
    setAlert: (uid, gid, placeId, alert) => updateDoc(mine(uid, gid), { [`alerts.${placeId}`]: alert }),

    subscribeGroup: (gid, cb, onError) => onSnapshot(groupRef(gid), (s) => s.exists() && cb({ id: gid, ...s.data() }), onError),
    subscribeMembers: (gid, cb, onError) =>
      onSnapshot(sub(gid, 'members'), (s) => cb(rows(s).sort((a, b) => a.joinedAt - b.joinedAt)), onError),
    subscribeLocations: (gid, cb, onError) =>
      onSnapshot(sub(gid, 'locations'), (s) => cb(Object.fromEntries(s.docs.map((d) => [d.id, d.data()]))), onError),
    subscribePlaces: (gid, cb, onError) =>
      onSnapshot(sub(gid, 'places'), (s) => cb(rows(s).sort((a, b) => a.createdAt - b.createdAt)), onError),
    subscribeEvents(gid, { from, to, max = 300 }, cb, onError) {
      const range = [where('at', '>=', from)];
      if (to) range.push(where('at', '<', to));
      return onSnapshot(query(sub(gid, 'events'), ...range, orderBy('at', 'desc'), limit(max)), (s) => cb(eventRows(s)), onError);
    },

    savePlace(gid, { id, ...data }) {
      return id ? updateDoc(sub(gid, 'places', id), data) : setDoc(doc(sub(gid, 'places')), { ...data, createdAt: Date.now() });
    },
    deletePlace: (gid, id) => deleteDoc(sub(gid, 'places', id)),

    writeLocation: (gid, uid, data) => setDoc(sub(gid, 'locations', uid), data),
    async addEvent(gid, ev) {
      const id = `${ev.uid}_${ev.placeId || ev.type}_${ev.at}`;
      await setDoc(sub(gid, 'events', id), packNear(ev));
      // 앱을 닫아 둔 아이폰에 알린다. 실패해도 기록은 남아 있다
      this.callServer('/notify', { gid, id }).catch(() => {});
    },

    addVisited: (gid, uid, cells) => setDoc(sub(gid, 'visited', uid), { cells: arrayUnion(...cells) }, { merge: true }),
    /** 잔 곳은 다녀온 동네와 같은 문서에 둔다. 보관 기간이 지난 밤은 이때 지운다 */
    async saveNights(gid, uid, found) {
      const ref = sub(gid, 'visited', uid);
      const oldest = dayKey(Date.now() - TRACK_KEEP_DAYS * 86400_000);
      const all = { ...(await getDoc(ref)).data()?.nights, ...found };
      await setDoc(ref, { nights: Object.fromEntries(Object.entries(all).filter(([day]) => day >= oldest)) }, { mergeFields: ['nights'] });
    },
    /** { uid: { 날짜: { lat, lng } } } */
    subscribeNights: (gid, cb, onError) =>
      onSnapshot(sub(gid, 'visited'), (s) => cb(Object.fromEntries(s.docs.map((d) => [d.id, d.data().nights || {}]))), onError),
    /** { uid: [칸...] } */
    subscribeVisited: (gid, cb, onError) =>
      onSnapshot(sub(gid, 'visited'), (s) => cb(Object.fromEntries(s.docs.map((d) => [d.id, d.data().cells || []]))), onError),

    sendSos: (gid, uid, data) => setDoc(sub(gid, 'sos', uid), data),
    updateSos: (gid, uid, patch) => updateDoc(sub(gid, 'sos', uid), patch),
    clearSos: (gid, uid) => deleteDoc(sub(gid, 'sos', uid)),
    subscribeSos: (gid, cb, onError) => onSnapshot(sub(gid, 'sos'), (s) => cb(rows(s)), onError),

    /** 최근 추억 앨범. count 를 늘려 가며 끝까지 볼 수 있다 */
    subscribeAlbum: (gid, count, cb, onError) =>
      onSnapshot(query(sub(gid, 'memories'), orderBy('at', 'desc'), limit(count)), (s) => cb(rows(s)), onError),
    subscribePlaceMemories: (gid, placeId, cb, onError) =>
      onSnapshot(query(sub(gid, 'memories'), where('placeId', '==', placeId)), (s) => cb(rows(s).sort((a, b) => b.at - a.at)), onError),
    async addMemory(gid, memory) {
      const batch = writeBatch(db);
      batch.set(doc(sub(gid, 'memories')), memory);
      if (memory.thumb) batch.update(sub(gid, 'places', memory.placeId), { cover: memory.thumb });
      await batch.commit();
    },
    async deleteMemory(gid, memory) {
      await deleteDoc(sub(gid, 'memories', memory.id));
      if (!memory.thumb) return;
      // 지운 사진이 대표 사진이었으면 남은 사진 중 최신으로 바꾼다
      const place = await getDoc(sub(gid, 'places', memory.placeId));
      if (!place.exists() || place.data().cover !== memory.thumb) return;
      const left = rows(await getDocs(query(sub(gid, 'memories'), where('placeId', '==', memory.placeId))));
      const [next] = left.filter((m) => m.thumb).sort((a, b) => b.at - a.at);
      await updateDoc(place.ref, { cover: next?.thumb || null });
    },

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
    subscribeDayTrack(gid, uid, day, cb, onError) {
      return onSnapshot(query(sub(gid, 'tracks'), where('uid', '==', uid), where('day', '==', day)), (s) => {
        cb(s.docs.flatMap((d) => d.data().points).sort((a, b) => a.t - b.t));
      }, onError);
    },
    /** 여러 날 경로 한 번에: { 20261225: [점...] } */
    async readTracks(gid, uid, days) {
      const s = await getDocs(query(sub(gid, 'tracks'), where('uid', '==', uid), where('day', 'in', days)));
      const out = {};
      for (const d of s.docs) (out[d.data().day] ||= []).push(...d.data().points);
      for (const list of Object.values(out)) list.sort((a, b) => a.t - b.t);
      return out;
    },
    /** 장소마다 가족이 도착한 횟수. 문서를 읽지 않고 개수만 센다 */
    async visitCounts(gid, placeIds) {
      const all = await Promise.all(placeIds.map((id) => getCountFromServer(query(sub(gid, 'events'), where('placeId', '==', id), where('type', '==', 'arrive'))).then((r) => [id, r.data().count])));
      return Object.fromEntries(all);
    },
    /** '가는 중' 시작(trip) 또는 끝(null) */
    setTrip: (gid, uid, trip) => updateDoc(sub(gid, 'members', uid), { trip: trip || deleteField() }),
    /** 지금 뭐 해: { id, at } 또는 null */
    setMood: (gid, uid, mood) => updateDoc(sub(gid, 'members', uid), { mood: mood || deleteField() }),
    async clearMyHistory(uid, gid) {
      await deleteDoc(sub(gid, 'visited', uid));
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
