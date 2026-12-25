import { History, Map as MapIcon, MapPin, Settings } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import GroupSwitcher from './components/GroupSwitcher.jsx';
import SearchSheet from './components/SearchSheet.jsx';
import { Button } from './components/ui.jsx';
import { RADIUS } from './config.js';
import { useLive, useNow } from './hooks/useLive.js';
import { useWakeLock } from './hooks/useWakeLock.js';
import HistoryScreen from './screens/HistoryScreen.jsx';
import MapScreen from './screens/MapScreen.jsx';
import PlacesScreen from './screens/PlacesScreen.jsx';
import SettingsScreen from './screens/SettingsScreen.jsx';
import Welcome from './screens/Welcome.jsx';
import { notifyService } from './services/notifyService.js';
import { openStore } from './services/store/index.js';
import { createTracker } from './services/tracker.js';

const TABS = [
  { id: 'map', label: '지도', icon: MapIcon },
  { id: 'places', label: '장소관리', icon: MapPin },
  { id: 'history', label: '이동이력', icon: History },
  { id: 'settings', label: '설정', icon: Settings },
];
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* 저장 못 해도 동작에는 지장 없음 */ } };

function Message({ title, children }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-3 p-6">
      {title && <h1 className="text-xl font-bold">{title}</h1>}
      {children}
    </main>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const store = await openStore();
      const uid = await store.signIn();
      if (live) setSession({ store, uid });
    })().catch((e) => live && setError(e));
    return () => { live = false; };
  }, []);

  if (error) {
    const authOff = ['auth/admin-restricted-operation', 'auth/operation-not-allowed', 'auth/configuration-not-found'].includes(error.code);
    return (
      <Message title="시작하지 못했습니다">
        <p>{authOff ? 'Firebase 콘솔의 Authentication에서 ‘익명’ 로그인을 켜 주세요.' : '인터넷 연결과 Firebase 키를 확인한 뒤 다시 열어 주세요.'}</p>
        <p className="text-[13px] text-muted">{error.code || error.message}</p>
        <Button onClick={() => location.reload()}>다시 열기</Button>
      </Message>
    );
  }
  if (!session) return <Message><p className="text-center text-muted">여는 중</p></Message>;
  return <Main {...session} />;
}

function Main({ store, uid }) {
  const [listError, setListError] = useState(null);
  const groups = useLive((cb, err) => store.subscribeMyGroups(uid, cb, err), null, [uid], setListError);
  const [activeId, setActiveId] = useState(() => read('gyeot.group'));
  const [inviteCode] = useState(() => new URLSearchParams(location.search).get('code') || '');
  const [switcher, setSwitcher] = useState(null);

  const pick = useCallback((id) => {
    setActiveId(id);
    write('gyeot.group', id);
    setSwitcher(null);
    if (location.search) history.replaceState(null, '', location.pathname);
  }, []);

  // 이미 그룹이 있는 사람이 초대 링크를 열면 입장 화면부터 띄운다
  const opened = useRef(false);
  useEffect(() => {
    if (groups?.length && inviteCode && !opened.current) {
      opened.current = true;
      if (location.search) setSwitcher('join');
    }
  }, [groups, inviteCode]);

  // 추적은 화면과 별개로, 공유를 켠 모든 그룹에 대해 돈다
  const [gpsError, setGpsError] = useState(null);
  const tracker = useRef(null);
  useEffect(() => {
    tracker.current = createTracker({ store, uid, onSelf: () => setGpsError(null), onError: setGpsError });
    return () => tracker.current.destroy();
  }, [store, uid]);
  useEffect(() => { if (groups) tracker.current.setGroups(groups); }, [groups]);

  // 다른 가족의 도착·출발 알림 (모든 그룹)
  const [toastText, setToast] = useState('');
  const toastTimer = useRef(0);
  const toast = useCallback((text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 5000);
  }, []);
  const ids = (groups || []).map((g) => g.id).join();
  useEffect(() => {
    const from = Date.now();
    const seen = new Set();
    const offs = (groups || []).map((g) =>
      store.subscribeEvents(g.id, { from }, (list) => {
        for (const e of [...list].reverse()) {
          if (seen.has(e.id)) continue;
          seen.add(e.id);
          if (!e.notify || e.uid === uid) continue;
          const text = `${e.nickname}, ${e.placeName} ${e.type === 'arrive' ? '도착' : '출발'}`;
          toast(text);
          notifyService.show(g.name, text);
        }
      }, () => {}));
    return () => offs.forEach((off) => off());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids, store, uid]);

  if (listError) {
    return (
      <Message title="자료를 읽지 못했습니다">
        <p>{listError.code === 'permission-denied' ? 'Firebase 콘솔의 Firestore 규칙에 firestore.rules 내용을 붙여 넣고 게시해 주세요.' : '인터넷 연결을 확인한 뒤 다시 열어 주세요.'}</p>
        <Button onClick={() => location.reload()}>다시 열기</Button>
      </Message>
    );
  }
  if (!groups) return <Message><p className="text-center text-muted">여는 중</p></Message>;
  if (!groups.length) return <Welcome store={store} uid={uid} onEnter={pick} initialCode={inviteCode} />;

  const group = groups.find((g) => g.id === activeId) || groups[0];
  return (
    <>
      <GroupView
        key={group.id}
        store={store} uid={uid} group={group}
        gpsError={gpsError} onRetryGps={() => { setGpsError(null); tracker.current.retry(); }}
        onSwitch={() => setSwitcher('list')} toast={toast}
      />
      {switcher && (
        <GroupSwitcher store={store} uid={uid} groups={groups} activeId={group.id} onPick={pick} onClose={() => setSwitcher(null)}
          initialForm={switcher === 'join' ? 'join' : null} initialCode={switcher === 'join' ? inviteCode : ''} />
      )}
      {toastText && (
        <div role="status" className="fixed inset-x-3 top-[calc(72px+env(safe-area-inset-top))] z-[3000] mx-auto w-fit max-w-md rounded-full bg-ink px-5 py-3 text-center font-semibold text-white">
          {toastText}
        </div>
      )}
    </>
  );
}

function GroupView({ store, uid, group, gpsError, onRetryGps, onSwitch, toast }) {
  const [tab, setTab] = useState('map');
  const [draft, setDraftState] = useState(null);
  const [searching, setSearching] = useState(false);
  const [focus, setFocusState] = useState(null);
  const [denied, setDenied] = useState(false);
  const [wake, setWakeState] = useState(() => read('gyeot.wake') === '1');
  useWakeLock(wake && group.sharing);
  const now = useNow();

  const gid = group.id;
  const leaving = useRef(false); // 내가 나가는 중에 끊기는 것은 정상
  const lost = (e) => e.code === 'permission-denied' && !leaving.current && setDenied(true);
  const info = useLive((cb, err) => store.subscribeGroup(gid, cb, err), null, [gid], lost);
  const members = useLive((cb, err) => store.subscribeMembers(gid, cb, err), [], [gid], lost);
  const locations = useLive((cb, err) => store.subscribeLocations(gid, cb, err), {}, [gid]);
  const places = useLive((cb, err) => store.subscribePlaces(gid, cb, err), [], [gid]);

  useEffect(() => { store.pruneTracks(uid, gid).catch(() => {}); }, [store, uid, gid]);
  useEffect(() => {
    if (info && info.name !== group.name) store.syncGroupName(uid, gid, info.name).catch(() => {});
  }, [info, group.name, store, uid, gid]);

  const focusKey = useRef(0);
  const setFocus = (f) => setFocusState({ ...f, key: ++focusKey.current });
  const setDraft = (d) => {
    const next = d && { name: '', kind: 'etc', radius: RADIUS.initial, notify: true, ...d };
    if (next && !draft) setFocus({ lat: next.lat, lng: next.lng, zoom: 16 });
    setDraftState(next);
  };
  const editPlace = (p) => { setTab('map'); setDraft(p); };
  const saveDraft = async () => {
    const { id, name, kind, lat, lng, radius, notify } = draft;
    await store.savePlace(gid, { id, name: name.trim(), kind, lat, lng, radius, notify });
    setDraftState(null);
    toast(id ? '장소를 수정했습니다' : '장소를 추가했습니다');
  };
  const deleteDraft = async () => {
    await store.deletePlace(gid, draft.id);
    setDraftState(null);
    toast('장소를 삭제했습니다');
  };

  if (denied) {
    return (
      <Message title={`‘${group.name}’에 더 이상 들어갈 수 없습니다`}>
        <p>방장이 내보냈거나 그룹이 삭제되었습니다. 다시 들어가려면 새 초대 코드를 받으세요.</p>
        <Button onClick={() => store.forgetGroup(uid, gid)}>목록에서 지우기</Button>
        <Button tone="plain" onClick={onSwitch}>다른 그룹 보기</Button>
      </Message>
    );
  }

  const here = locations[uid];
  const banner = !group.sharing ? (
    <p className="pointer-events-auto w-fit rounded-card bg-card px-4 py-2 text-sm font-semibold">내 위치 공유가 꺼져 있습니다</p>
  ) : gpsError ? (
    <div className="pointer-events-auto max-w-sm rounded-card bg-card p-3 text-sm">
      <p className="font-bold">{gpsError.code === 'denied' ? '위치 권한이 꺼져 있습니다' : '지금 위치를 찾지 못하고 있습니다'}</p>
      <p className="mt-0.5 text-muted">{gpsError.code === 'denied' ? '폰 설정에서 이 브라우저(앱)의 위치를 ‘사용하는 동안 허용’으로 바꾼 뒤 다시 시도하세요.' : '창가나 바깥으로 옮기면 잡힐 수 있습니다.'}</p>
      <button type="button" onClick={onRetryGps} className="mt-1 min-h-11 font-bold text-brand underline">다시 시도</button>
    </div>
  ) : null;

  return (
    <div className="mx-auto flex h-dvh max-w-lg flex-col bg-paper">
      <main className="isolate min-h-0 flex-1">
        {tab === 'map' && (
          <MapScreen
            store={store} group={group} uid={uid} members={members} locations={locations} places={places} now={now}
            draft={draft} onDraft={setDraft} onSaveDraft={saveDraft} onDeleteDraft={deleteDraft}
            onSearch={() => setSearching(true)} onSwitch={onSwitch} banner={banner} focus={focus} setFocus={setFocus}
          />
        )}
        {tab === 'places' && (
          <PlacesScreen places={places} members={members} locations={locations} onSearch={() => setSearching(true)} onEdit={editPlace}
            onPickOnMap={() => { setTab('map'); toast('등록할 곳을 길게 누르세요'); }} />
        )}
        {tab === 'history' && <HistoryScreen store={store} group={group} uid={uid} members={members} places={places} />}
        {tab === 'settings' && (
          <SettingsScreen store={store} uid={uid} group={group} info={info} members={members} toast={toast} onSwitch={onSwitch} onLeaving={(v) => { leaving.current = v; }}
            wake={wake} setWake={(v) => { setWakeState(v); write('gyeot.wake', v ? '1' : '0'); }} />
        )}
      </main>
      <nav aria-label="메뉴" className="grid shrink-0 grid-cols-4 bg-card pb-[env(safe-area-inset-bottom)]">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}
            className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-bold ${tab === id ? 'text-brand' : 'text-muted'}`}>
            <span className={`grid h-7 w-14 place-items-center rounded-full ${tab === id ? 'bg-tint' : ''}`}><Icon size={21} /></span>
            {label}
          </button>
        ))}
      </nav>
      {searching && (
        <SearchSheet near={here} onClose={() => setSearching(false)}
          onPick={(r) => { setSearching(false); setTab('map'); setDraft({ name: r.name.slice(0, 20), lat: r.lat, lng: r.lng }); }} />
      )}
    </div>
  );
}
