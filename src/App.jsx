import { EmojiText } from './components/Emoji.jsx';
import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import AlwaysGuide, { useAlwaysOn } from './components/AlwaysGuide.jsx';
import BottomNav from './components/BottomNav.jsx';
import FamilySheet from './components/FamilySheet.jsx';
import GroupSwitcher from './components/GroupSwitcher.jsx';
import SearchSheet from './components/SearchSheet.jsx';
import { MemoryViewer, PlaceSheet } from './components/Memories.jsx';
import QuickSheet, { Burst } from './components/QuickSheet.jsx';
import { TripSheet, activeTrips } from './components/Trip.jsx';
import CityCard from './components/CityCard.jsx';
import { DayParty, DaysSheet } from './components/FamilyDays.jsx';
import Meet from './components/Meet.jsx';
import { MoodSheet, activeMood } from './components/Mood.jsx';
import { MySosPanel, SosAlert } from './components/Sos.jsx';
import { Button } from './components/ui.jsx';
import { saveMyNights } from './services/nights.js';
import { useBubbles } from './services/bubbles.js';
import { BUBBLE_MS, DEFAULT_CENTER, LOW_BATTERY, RADIUS, isStale, freshColor } from './config.js';
import { plainText } from './emoji.js';
import { useLive, useNow } from './hooks/useLive.js';
import { createPush } from './native/push.js';
import InviteSheet from './components/InviteSheet.jsx';
import { createNativeTracker, isNative, onAppLink } from './native/bridge.js';
import { useWalk } from './hooks/useWalk.js';
import { useWakeLock } from './hooks/useWakeLock.js';
import HistoryScreen from './screens/HistoryScreen.jsx';
import Curtain, { Wait } from './components/Curtain.jsx';
import { cruiseZoom } from './components/Compass.jsx';
import MapScreen from './screens/MapScreen.jsx';
import PlacesScreen, { peopleAt } from './screens/PlacesScreen.jsx';
import SettingsScreen from './screens/SettingsScreen.jsx';
import Welcome from './screens/Welcome.jsx';
import { eventText, shouldToast } from './services/eventText.js';
import { addGone, goneFrom } from './services/gonePlaces.js';
import NewsBanner from './components/NewsBanner.jsx';
import RareCard from './components/RareCard.jsx';
import PrizeCard from './components/PrizeCard.jsx';
import { YangNews } from './components/Yang.jsx';
import { CupBoard, CupGot, CupNews } from './components/Cup.jsx';
import { addCup, cupEvent, cupRank, giveGift, readCups, turnCups } from './services/cups.js';
import WishOpen from './components/WishOpen.jsx';
import { EACH } from './services/badges.js';
import { addHit, BONUS, makeAnswer, makeWish, markWon, raidState, readRaid, wishTime } from './services/play.js';
import { BOOTHS } from './services/booths.js';
import { besideMe, catchOne, monster, readMon, yangRank, yangRound, yangScore } from './services/monsters.js';
import { addPin, asPin, FIXED, SECTION, pinsFrom, splitTraps, trapAt } from './services/pins.js';
import { addFix } from './services/roadLimit.js';
import { talking } from './services/talk.js';
import { nextStop, stopOld } from './services/stopped.js';
import { gatherAtPlaces, gatherNear, together } from './services/insights.js';
import { inCar, trackCars } from './services/cars.js';
import { addDay, dropDay } from './services/days.js';
import { meeting } from './services/meeting.js';
import { setFamilySections } from './services/section.js';
import { setSelfFix, useSelfFix, withSelf } from './services/selfFix.js';
import { readInvite } from './services/invite.js';
import { locationService } from './services/locationService.js';
import { notifyService } from './services/notifyService.js';
import { readSticker } from './services/sticker.js';
import { openStore } from './services/store/index.js';
import { createTracker } from './services/tracker.js';

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* 저장 못 해도 동작에는 지장 없음 */ } };

// 아직 자료가 안 왔다는 표시. 빈 목록과 구별한다
const NO_PLACES = [];
const NO_SPOTS = {};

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
  if (!session) return <Wait />;
  return <Main {...session} />;
}

function Main({ store, uid }) {
  const [listError, setListError] = useState(null);
  const groups = useLive((cb, err) => store.subscribeMyGroups(uid, (l) => cb(l.map(freshColor)), err), null, [uid], setListError);
  const [activeId, setActiveId] = useState(() => read('kkiri.group'));
  const [invite, setInvite] = useState(() => readInvite(location.href)); // 받은 초대장 { code, to }
  const [fresh, setFresh] = useState(null); // 방금 만든 그룹: 바로 초대부터
  const [switcher, setSwitcher] = useState(null);

  const groupsNow = useRef([]);
  groupsNow.current = groups || [];
  const pick = useCallback((id) => {
    setActiveId(id);
    write('kkiri.group', id);
    setSwitcher(null);
    setInvite(null);
    if (location.search) history.replaceState(null, '', location.pathname);
  }, []);

  // 이미 그룹이 있는 사람이 초대 링크를 열면 입장 화면부터 띄운다
  useEffect(() => onAppLink((url) => { const i = readInvite(url); if (i) setInvite(i); }), []);
  const hasGroups = Boolean(groups?.length);
  useEffect(() => {
    if (!hasGroups || !invite) return;
    // 이미 들어와 있는 그룹의 초대장이면 그 그룹을 보여 준다
    store.findGroup(invite.code).catch(() => null).then((g) => {
      if (g && groupsNow.current.some((x) => x.id === g.groupId)) pick(g.groupId);
      else setSwitcher('join');
    });
  }, [hasGroups, invite, store, pick]);

  // 추적은 화면과 별개로, 공유를 켠 모든 그룹에 대해 돈다
  const [gpsError, setGpsError] = useState(null);
  const tracker = useRef(null);
  useEffect(() => {
    const make = isNative && !store.isDemo ? createNativeTracker : createTracker;
    tracker.current = make({ store, uid, onSelf: (at) => { setGpsError(null); if (at) setSelfFix({ ...at, updatedAt: Date.now() }); }, onError: setGpsError });
    return () => tracker.current.destroy();
  }, [store, uid]);
  useEffect(() => { if (groups) tracker.current.setGroups(groups); }, [groups]);

  // 아이폰 앱: 닫아 두어도 알림이 오게 내 알림 주소를 서버에 알려 둔다
  const [push] = useState(() => createPush(store));
  useEffect(() => { if (groups) push.setGroups(groups); }, [groups, push]);

  const [toasts, setToasts] = useState([]);
  const toastId = useRef(0);
  const toast = useCallback((text) => {
    const id = ++toastId.current;
    setToasts((list) => [...list, { id, text }].slice(-2));
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 4000);
  }, []);

  // 새 한마디·도착 소식은 얼굴과 함께 위쪽 띠로. 누르면 그 그룹에서 답장하거나 자리를 본다
  const [news, setNews] = useState(null);
  const [opening, setOpening] = useState(null);
  const faces = useRef({});
  const keepFaces = useCallback((g, list) => { faces.current[g] = list; }, []);
  // 스티커를 주고받으면 화면에 잠깐 떠오른다
  const [burst, setBurst] = useState(null);
  const [meet, setMeet] = useState(null);
  const showMeet = useCallback((people) => {
    const id = Date.now();
    setMeet({ id, people });
    setTimeout(() => setMeet((m) => (m?.id === id ? null : m)), 4200);
  }, []);
  const [arrival, setArrival] = useState(null);
  const showCity = useCallback((c) => {
    const id = Date.now();
    setArrival({ id, ...c });
    setTimeout(() => setArrival((a) => (a?.id === id ? null : a)), 5700);
  }, []);
  const showBurst = useCallback((emoji, count = 1) => {
    const id = Date.now();
    setBurst({ id, emoji, count });
    setTimeout(() => setBurst((b) => (b?.id === id ? null : b)), 3600);
  }, []);

  // 도착·출발, 한마디, SOS 는 지금 보는 그룹이 아니어도 모두 받는다
  const ids = (groups || []).map((g) => g.id).join();
  const [sosMap, setSosMap] = useState({});
  const alertsNow = useRef({});
  alertsNow.current = Object.fromEntries((groups || []).map((g) => [g.id, g.alerts]));
  useEffect(() => {
    const from = Date.now();
    const seen = new Set();
    const offs = (groups || []).flatMap((g) => [
      store.subscribeEvents(g.id, { from }, (list) => {
        for (const e of [...list].reverse()) {
          if (seen.has(e.id)) continue;
          seen.add(e.id);
          const text = eventText(e);
          const wanted = shouldToast(e, uid, alertsNow.current[g.id]);
          if (e.type === 'city') showCity({ uid: e.uid, name: e.nickname, from: e.from, to: e.to, abroad: e.code !== 'KR' || /[ ]/.test(e.from) });
          else if (wanted && !(e.type === 'msg' && e.uid === talking.id)) { if (e.uid === uid) toast(text); else setNews({ ...e, gid: g.id, groupName: g.name }); }
          const sticker = e.type === 'msg' && readSticker(e.text);
          if (sticker && (e.uid === uid || wanted)) showBurst(sticker.emoji, sticker.count);
          if (e.uid !== uid && (e.type === 'sos' || wanted)) notifyService.show(g.name, plainText(text));
        }
      }, () => {}),
      store.subscribeSos(g.id, (list) => setSosMap((m) => ({ ...m, [g.id]: list })), () => {}),
    ]);
    return () => {
      offs.forEach((off) => off());
      setSosMap({});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids, store, uid]);

  const [acked, setAcked] = useState(() => (read('kkiri.sosAck') || '').split(',').slice(-50));
  const [jump, setJump] = useState(null);
  const alerts = (groups || []).flatMap((g) =>
    (sosMap[g.id] || []).filter((x) => x.id !== uid && !acked.includes(`${x.id}@${x.at}`)).map((x) => ({ g, sos: x })));
  // 내 SOS 창의 전화 버튼을 토스트가 가리지 않게 아래로 내린다
  const mySosOn = Object.values(sosMap).some((list) => list.some((x) => x.id === uid));
  const ack = ({ g, sos }) => {
    const next = [...acked, `${sos.id}@${sos.at}`];
    setAcked(next);
    write('kkiri.sosAck', next.join());
    store.addEvent(g.id, { type: 'msg', uid, nickname: g.nickname, to: sos.id, toName: sos.nickname, text: 'SOS 확인했어', at: Date.now() }).catch(() => {});
    toast(`${sos.nickname}에게 확인했다고 알렸습니다`);
  };

  if (listError) {
    return (
      <Message title="자료를 읽지 못했습니다">
        <p>{listError.code === 'permission-denied' ? 'Firebase 콘솔의 Firestore 규칙에 firestore.rules 내용을 붙여 넣고 게시해 주세요.' : '인터넷 연결을 확인한 뒤 다시 열어 주세요.'}</p>
        <Button onClick={() => location.reload()}>다시 열기</Button>
      </Message>
    );
  }
  if (!groups) return <Wait />;
  if (!groups.length) return <Welcome store={store} uid={uid} key={invite?.code || ''} onEnter={(id, made) => { pick(id); if (made) setFresh(id); }} initialCode={invite?.code} initialName={invite?.to} />;

  const group = groups.find((g) => g.id === activeId) || groups[0];
  return (
    <>
      <GroupView
        key={group.id}
        store={store} uid={uid} group={group}
        gpsError={gpsError} onRetryGps={() => { setGpsError(null); tracker.current.retry(); }}
        onSwitch={() => setSwitcher('list')} onPick={pick} onForm={setSwitcher} toast={toast}
        groups={groups} sosList={sosMap[group.id] || []} jump={jump?.gid === group.id ? jump : null}
        onMeet={showMeet} startInvite={fresh === group.id} onInvited={() => setFresh(null)} onCity={showCity} arrival={arrival} push={push} onFaces={keepFaces} opening={opening?.gid === group.id ? opening : null}
        onForgetVisited={(gid) => tracker.current.forgetVisited(gid)}
      />
      {switcher && (
        <GroupSwitcher store={store} uid={uid} groups={groups} activeId={group.id} onPick={pick} onClose={() => { setSwitcher(null); setInvite(null); }}
          initialForm={switcher === 'list' ? null : switcher} initialCode={invite?.code} initialName={invite?.to} />
      )}
      {burst && <Burst key={burst.id} emoji={burst.emoji} count={burst.count} />}
      {meet && <Meet key={meet.id} people={meet.people} />}
      <div className="pointer-events-none fixed inset-x-3 top-[calc(12px+env(safe-area-inset-top))] z-[3000] mx-auto flex max-w-[calc(32rem-24px)] flex-col gap-2">
        {alerts.map((a) => (
          <SosAlert key={`${a.g.id}${a.sos.id}`} sos={a.sos} groupName={a.g.name} onAck={() => ack(a)}
            onShow={() => { pick(a.g.id); setJump({ gid: a.g.id, uid: a.sos.id, lat: a.sos.lat, lng: a.sos.lng, key: Date.now() }); }} />
        ))}
        {news && (
          <div className={alerts.length ? '' : mySosOn ? 'mt-[330px]' : 'mr-[72px]'}>
            <NewsBanner key={news.id} e={news} member={faces.current[news.gid]?.find((m) => m.id === news.uid)} groupName={news.gid === group.id ? '' : news.groupName} onClose={() => setNews(null)}
              onOpen={() => { if (news.gid !== group.id) pick(news.gid); setOpening({ gid: news.gid, uid: news.uid, talk: news.type === 'msg', key: Date.now() }); setNews(null); }} />
          </div>
        )}
        <div role="status" className={`flex flex-col items-center gap-1.5 ${alerts.length ? '' : news ? 'mt-7' : mySosOn ? 'mt-[330px]' : 'mt-[104px]'}`}>
          {toasts.map((t) => <p key={t.id} className="rounded-full bg-ink px-5 py-2.5 text-center font-semibold text-white"><EmojiText>{t.text}</EmojiText></p>)}
        </div>
      </div>
    </>
  );
}

// 가족을 눌러 보러 갈 때의 크기: 골목과 건물이 보이게 가까이(더 가까이 보고 있었으면 그대로). 차로 달리는 중이면 길이 보이게
const closeUp = (loc) => (loc.status === 'vehicle' ? { zoom: cruiseZoom() } : { near: 18 });

function GroupView({ store, uid, group, groups, gpsError, onRetryGps, onSwitch, onPick, onForm, toast, sosList, jump, onForgetVisited, onMeet, onCity, arrival, push, onFaces, opening, startInvite, onInvited }) {
  const [tab, setTab] = useState('map');
  const [draft, setDraftState] = useState(null);
  const [searching, setSearching] = useState(false);
  const [inviting, setInviting] = useState(startInvite);
  useEffect(() => { if (startInvite) setInviting(true); }, [startInvite]); // 저장이 끝났다는 소식보다 그룹이 먼저 뜰 때가 있다
  const [focus, setFocusState] = useState(null);
  const [denied, setDenied] = useState(false);
  const [wake, setWakeState] = useState(() => read('kkiri.wake') === '1');
  useWakeLock(wake && group.sharing);
  const now = useNow();

  const gid = group.id;
  const always = useAlwaysOn(group.sharing);
  const [guide, setGuide] = useState(true);
  const closeGuide = useCallback(() => setGuide(false), []);
  const leaving = useRef(false); // 내가 나가는 중에 끊기는 것은 정상
  const lost = (e) => e.code === 'permission-denied' && !leaving.current && setDenied(true);
  const info = useLive((cb, err) => store.subscribeGroup(gid, cb, err), null, [gid], lost);
  const members = useLive((cb, err) => store.subscribeMembers(gid, (l) => cb(l.map(freshColor)), err), [], [gid], lost);
  const liveLocations = useLive((cb, err) => store.subscribeLocations(gid, cb, err), NO_SPOTS, [gid]);
  const selfFix = useSelfFix();
  const places = useLive((cb, err) => store.subscribePlaces(gid, cb, err), NO_PLACES, [gid]);

  useEffect(() => { store.pruneTracks(uid, gid).catch(() => {}); }, [store, uid, gid]);
  useEffect(() => {
    if (info && info.name !== group.name) store.syncGroupName(uid, gid, info.name).catch(() => {});
  }, [info, group.name, store, uid, gid]);

  const focusKey = useRef(0);
  const setFocus = (f) => setFocusState({ ...f, key: ++focusKey.current });
  const [selected, setSelected] = useState(null);
  const [family, setFamily] = useState(false);
  const [view, setViewState] = useState({ path: true, scratch: false });
  const setView = (patch) => setViewState((v) => ({ ...v, ...patch }));
  // 저녁 7시부터 아침 6시까지는 밤 지도로 시작한다
  const [mode, setModeState] = useState(() => { const h = new Date().getHours(); return h >= 19 || h < 6 ? 'night' : 'day'; });
  // 지도 종류는 이 기기에만 기억한다
  const [sat, setSatState] = useState(() => { try { return localStorage.getItem('kkiri:sat') === '1'; } catch { return false; } });
  const [cams, setCamsState] = useState(() => { try { return localStorage.getItem('kkiri:cams') !== '0'; } catch { return true; } });
  const setCams = (v) => {
    setCamsState(v);
    try { localStorage.setItem('kkiri:cams', v ? '1' : '0'); } catch { /* 저장이 막혀도 전환은 된다 */ }
  };
  const [mons, setMonsState] = useState(() => { try { return localStorage.getItem('kkiri:mons') !== '0'; } catch { return true; } });
  const setMons = (v) => {
    setMonsState(v);
    try { localStorage.setItem('kkiri:mons', v ? '1' : '0'); } catch { /* 저장이 막혀도 전환은 된다 */ }
  };
  const [signs, setSignsState] = useState(() => { try { return localStorage.getItem('kkiri:signs') !== '0'; } catch { return true; } });
  const setSigns = (v) => {
    setSignsState(v);
    try { localStorage.setItem('kkiri:signs', v ? '1' : '0'); } catch { /* 저장이 막혀도 전환은 된다 */ }
  };
  const setSat = (v) => {
    setSatState(v);
    try { localStorage.setItem('kkiri:sat', v ? '1' : '0'); } catch { /* 저장이 막혀도 전환은 된다 */ }
  };
  const [openPlaceId, setOpenPlaceId] = useState(null);
  const [memory, setMemory] = useState(null);
  const [quick, setQuick] = useState(null);
  const openPlace = places.find((p) => p.id === openPlaceId);

  // SOS 위치가 평소 위치보다 새것이면(공유를 꺼 둔 경우 포함) 그 위치를 지도에 보여 준다
  const heardLocations = group.sharing ? withSelf(liveLocations, uid, selfFix) : liveLocations;
  // 위치가 끊긴 채 남은 속도는 지운다. 새 위치가 안 와도 제때 다시 그리도록 시간을 맞춰 둔다
  const [, wake0] = useState(0);
  const untilStop = nextStop(heardLocations, Date.now());
  useEffect(() => {
    if (untilStop == null) return undefined;
    const t = setTimeout(() => wake0((n) => n + 1), untilStop + 50);
    return () => clearTimeout(t);
  });
  // 차로 가다 잠깐 선 사람은 차에 탄 그대로 두고, 집이나 옆 사람 자리로 끌어다 놓지 않는다
  const cars = useRef({});
  const going = stopOld(heardLocations, Date.now());
  cars.current = trackCars(cars.current, going, Date.now());
  const riding = inCar(cars.current);
  for (const id of riding) if (going[id]) going[id] = { ...going[id], inCar: true };
  const locations = gatherNear(gatherAtPlaces(going, places, riding), now, [...sosList.map((x) => x.id), ...riding]);
  for (const x of sosList) {
    const loc = locations[x.id];
    if (x.lat != null && (!loc || (x.locAt || x.at) > loc.updatedAt)) {
      locations[x.id] = { battery: null, place: null, ...loc, lat: x.lat, lng: x.lng, status: 'still', settled: false, speedKmh: 0, updatedAt: x.locAt || x.at };
    }
  }

  // 아침에 처음 열면 간밤에 잔 곳을 기록한다 (경로가 저장되는 공유 중일 때만)
  const spot = useRef(null);
  spot.current = liveLocations[uid];
  useEffect(() => {
    if (!group.sharing) return undefined;
    const run = () => { if (!document.hidden) saveMyNights(store, gid, uid, spot.current).catch(() => {}); };
    const t = setTimeout(run, 8000);
    document.addEventListener('visibilitychange', run);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', run); };
  }, [store, gid, uid, group.sharing]);

  // 최근 한마디를 지도 말풍선으로
  const [mounted] = useState(() => Date.now());
  const recent = useLive((cb) => store.subscribeEvents(gid, { from: mounted - BUBBLE_MS }, cb), [], [gid]);
  const bubbles = useBubbles(recent, tab === 'map');

  // 다른 화면에서 'SOS 위치 보기'를 눌렀을 때
  useEffect(() => {
    if (!jump) return;
    setTab('map');
    setSelected(jump.uid);
    setFocus({ lat: jump.lat, lng: jump.lng, near: 18 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jump?.key]);

  /** 인터넷이 끊기면 Firestore 가 보관했다가 보내므로, 오래 걸리면 'queued' 로 알려 준다 */
  const settle = (promise, ms) => Promise.race([promise.then(() => 'sent'), new Promise((r) => setTimeout(() => r('queued'), ms))]);

  const sendQuick = async (target, text) => {
    const to = target.id === uid ? null : target;
    setQuick(null);
    try {
      const r = await settle(store.addEvent(gid, { type: 'msg', uid, nickname: group.nickname, text, at: Date.now(), ...(to && { to: to.id, toName: to.nickname }) }), 6000);
      if (r !== 'sent' || !to || talking.id !== to.id) toast(r === 'sent' ? `${to ? `${to.nickname}에게` : '모두에게'} ‘${text}’ 보냈습니다` : '인터넷이 연결되면 보냅니다');
    } catch {
      toast('보내지 못했습니다. 다시 눌러 주세요.');
    }
  };

  // 배터리가 얼마 안 남은 가족을 한 번씩 알린다
  const warned = useRef({});
  useEffect(() => {
    for (const m of members) {
      const loc = liveLocations[m.id];
      if (!loc || loc.battery == null || m.id === uid) continue;
      if (loc.charging || loc.battery > LOW_BATTERY + 5) warned.current[m.id] = false;
      else if (loc.battery <= LOW_BATTERY && !warned.current[m.id] && !isStale(loc, Date.now())) {
        warned.current[m.id] = true;
        const text = `${m.nickname} 배터리가 ${loc.battery}% 남았습니다`;
        toast(text);
        notifyService.show(group.name, text);
      }
    }
  }, [liveLocations, members, uid, toast, group.name]);

  // 떨어져 있던 가족과 방금 만났을 때 (services/meeting.js). 앱을 껐다 켜도 이어지게 이 폰에 적어 둔다
  const apart = useRef(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const now = Date.now();
    const me = liveLocations[uid];
    if (!me || isStale(me, now) || !members.length) return undefined;
    const key = `kkiri.apart2.${gid}`;
    try { apart.current ||= JSON.parse(localStorage.getItem(key)) || {}; } catch { apart.current ||= {}; }
    const mine = together(members, liveLocations, now).find((g) => g.ids.includes(uid));
    const ids = (mine?.ids || []).filter((x) => x !== uid);
    const others = members.filter((m) => m.id !== uid && liveLocations[m.id] && !isStale(liveLocations[m.id], now)).map((m) => ({ id: m.id, loc: liveLocations[m.id] }));
    const r = meeting(apart.current, me, others, ids, now);
    if (JSON.stringify(r.state) !== JSON.stringify(apart.current)) { try { localStorage.setItem(key, JSON.stringify(r.state)); } catch { /* 이번에만 */ } }
    apart.current = r.state;
    if (r.met.length) onMeet([uid, ...ids].map((x) => members.find((m) => m.id === x)).filter(Boolean));
    if (!r.wait) return undefined;
    const t = setTimeout(() => setTick((n) => n + 1), 21_000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveLocations, members, tick]);

  // 가는 중
  const [tripping, setTripping] = useState(false);
  const endTrip = () => store.setTrip(gid, uid, null).catch(() => {});
  const startTrip = async (goal) => {
    try {
      const at = Date.now();
      await settle(store.setTrip(gid, uid, { ...goal, at }), 6000);
      store.addEvent(gid, { type: 'msg', uid, nickname: group.nickname, text: `${goal.name} 가는 중`.slice(0, 40), at }).catch(() => {});
      setSelected(null);
      toast('가족 지도에 도착 예정을 띄웠습니다');
    } catch {
      toast('알리지 못했습니다. 다시 눌러 주세요.');
    }
    setTripping(false);
  };
  // 제한 속도 고치기: 내 프로필에 붙여 두면 가족 모두가 읽는다. 내가 든 모든 그룹에 똑같이 넣는다
  const shareMine = async (key, change, said) => {
    const mine = groups.map((g) => g[key] || []).reduce((a, b) => (b.length > a.length ? b : a), []);
    try {
      const r = await settle(Promise.all(groups.map((g) => store.updateProfile(uid, g.id, { [key]: change(mine) }))), 6000);
      toast(r === 'queued' ? '인터넷이 이어지면 가족에게 적용됩니다' : said);
    } catch {
      toast('바꾸지 못했습니다. 다시 눌러 주세요.');
    }
  };
  const stamp = ({ lat, lng }) => ({ lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)), at: Date.now() });
  const fixLimit = (r, limit) => shareMine('limits', (mine) => addFix(mine, { road: r.road, limit, ...stamp(r) }), limit ? `${r.road || '이 길'}을 ${limit}으로 고쳤습니다` : '원래대로 되돌렸습니다');
  // 몬스터: 여러 그룹 중 가장 많이 모은 것이 최신이다. 연달아 잡아도 빠지지 않게 방금 잡은 것은 따로 쥐고 있는다
  const [caught, setCaught] = useState(null);
  const [rare, setRare] = useState(null);
  const bags = [caught, ...groups.map((g) => g.mon)].filter(Boolean);
  const mon = bags.reduce((a, b) => (readMon(b, now).total > readMon(a, now).total ? b : a), bags[0] || null);
  const monRef = useRef(null);
  monRef.current = mon;
  // 받은 배지는 하나씩 차례로 보여 준다
  const [prizes, setPrizes] = useState([]);
  // 걸음 배지를 새로 채우면 도장을 찍어 준다
  const walk = useWalk(store, gid, members.find((m) => m.id === uid), (fresh) => setPrizes((l) => [...l, ...fresh.slice(-3).map((step) => ({ step }))]));
  // 온 가족 대장: 내가 든 그룹마다 따로 싸운다. 연달아 보태도 빠지지 않게 방금 것을 쥐고 있는다
  const raids = useRef({});
  const hitRaid = (power, only, round) => Object.fromEntries((only ? [group] : groups).map((g) => {
    const [a, b] = [readRaid(g.raid, Date.now()), readRaid(raids.current[g.id], Date.now())];
    return [g.id, (raids.current[g.id] = addHit(b.d > a.d ? b : a, power, Date.now(), round))];
  }));
  const saveMine = async (patch, said) => {
    try {
      const r = await settle(store.updateProfile(uid, gid, patch), 6000);
      if (said) toast(r === 'queued' ? '인터넷이 이어지면 저장됩니다' : said);
    } catch { toast('저장하지 못했습니다. 다시 눌러 주세요.'); }
  };
  const mineNow = members.find((m) => m.id === uid);
  const [daysOpen, setDaysOpen] = useState(false);
  const saveWish = (text) => saveMine({ wish: makeWish(text, wishTime(Date.now()).year) }, '소원을 적었습니다');
  const saveAnswer = (text) => saveMine({ ask: makeAnswer(mineNow?.ask, text, Date.now()) }, '답을 적었습니다');
  const fightRaid = (n) => saveMine({ raid: hitRaid(n, true, true)[gid] }, n ? `대장을 ${n}만큼 공격했습니다` : '');
  // 가족의 힘이 모여 대장이 쓰러졌으면 내 기록에도 남기고 한 번 축하한다
  const raidNow = raidState(members, now);
  useEffect(() => {
    if (!raidNow.done || !mineNow) return;
    if (!readRaid(mineNow.raid, Date.now()).won.includes(raidNow.w)) {
      const a = readRaid(mineNow.raid, Date.now());
      const b = readRaid(raids.current[gid], Date.now());
      raids.current[gid] = markWon(b.d > a.d ? b : a, Date.now());
      saveMine({ raid: raids.current[gid] });
    }
    const key = `kkiri.raid.${gid}`;
    if (read(key) === raidNow.w) return;
    write(key, raidNow.w);
    setPrizes((l) => [...l, { boss: raidNow.boss }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raidNow.done, raidNow.w, Boolean(mineNow)]);
  const catchMon = async (spot) => {
    const had = readMon(monRef.current, Date.now()).all[spot.id];
    const next = catchOne(monRef.current, spot, Date.now());
    if (!next) return;
    monRef.current = next;
    setCaught(next);
    const kind = monster(spot.id);
    const total = readMon(next, Date.now()).total;
    if (total % EACH === 0) setPrizes((l) => [...l, { n: total / EACH, star: next.bd.s.includes(total / EACH) }]);
    const raid = hitRaid(kind.boss ? BONUS.boss : kind.rare || kind.local ? BONUS.rare : BONUS.plain);
    if (kind.rare || kind.event || kind.local) {
      navigator.vibrate?.([60, 60, 60, 60, 160]);
      setRare({ id: spot.id, name: spot.name, where: kind.where, say: kind.say, mean: kind.mean, hard: kind.rare, lang: kind.lang, n: (had || 0) + 1, event: kind.event, boss: kind.boss, solo: kind.solo, with: kind.boss && !kind.solo && besideMe(locations, uid, Date.now()).map((id) => members.find((m) => m.id === id)?.nickname).filter(Boolean).join(', ') });
    } else {
      navigator.vibrate?.(60);
      if (kind.yang) { const w = yangRound(Date.now()); const rank = yangRank(members, uid, next, w); toast(`${spot.name} 잡았다! 이번 주 ${yangScore(next, w).n}마리, 지금 ${rank.findIndex((x) => x.m.id === uid) + 1}등`); } else toast(had ? `${spot.name} 잡았다! ${had + 1}마리째` : `${spot.name}, 도감에 새로 들어왔어요`);
    }
    try { await settle(Promise.all(groups.map((g) => store.updateProfile(uid, g.id, { mon: next, raid: raid[g.id] }))), 6000); } catch { /* 다음에 잡을 때 함께 저장된다 */ }
  };
  // 커피컵: 방장이 켠 그룹에서만. 연달아 잡아도 빠지지 않게 방금 것을 쥐고 있는다
  const cupOn = cupEvent(members, info?.ownerUid);
  const [cupGot, setCupGot] = useState(null);
  const [cupBoard, setCupBoard] = useState(false);
  const cupRef = useRef({});
  const held = cupRef.current[gid];
  const myCups = (held?.length || 0) > (mineNow?.cups?.length || 0) ? held : mineNow?.cups;
  const cup = cupOn && { event: cupOn, mine: readCups(myCups, cupOn, now), rank: cupRank(members, uid, myCups, cupOn, now), owner: info.ownerUid };
  const catchCup = (spot) => {
    const next = addCup(cupRef.current[gid] || myCups, spot, cupOn, Date.now());
    if (!next) return;
    cupRef.current[gid] = next;
    navigator.vibrate?.([60, 60, 160]);
    setCupGot({ k: spot.cup, ...readCups(next, cupOn, Date.now()) });
    saveMine({ cups: next });
  };
  const setCup = (on) => saveMine({ cupOn: turnCups(mineNow?.cupOn, on, Date.now()) }, on ? '커피컵을 잡아라, 시작했습니다!' : '커피컵을 쉽니다. 모은 칸은 남아 있습니다');
  const giveCup = (id, at) => saveMine({ cupOn: giveGift(mineNow.cupOn, id, at) }, '줬다고 표시했습니다');
  // 없어진 곳: 가족 모두의 지도에서 뺀다. 설정에서 되돌린다. 목록이 그대로면 지도를 다시 그리지 않는다
  const goneKey = JSON.stringify(goneFrom(members));
  const gone = useMemo(() => JSON.parse(goneKey), [goneKey]);
  const pinsKey = JSON.stringify(pinsFrom(members));
  const { shops: pins, traps, secs } = useMemo(() => splitTraps(JSON.parse(pinsKey)), [pinsKey]);
  useMemo(() => setFamilySections(secs), [secs]);
  const allTraps = useMemo(() => [...traps, ...BOOTHS], [traps]);
  // 이동식 단속을 본 자리. 카메라 표시를 꺼 두었으면 방금 넣은 것이 안 보이므로 함께 켠다
  // 넣은 자리의 번호를 돌려준다. 고정식은 바로 제한 속도를 고르게 한다
  const markTrap = (p) => {
    const mark = trapAt(traps, { ...p, ...stamp(p) }, crypto.randomUUID());
    setCams(true);
    shareMine('pins', (mine) => addPin(mine, mark), mark.kind !== FIXED ? '카메라 출몰지역으로 표시했습니다. 그룹 모두에게 보입니다' : mark.limit ? `고정식 카메라, 제한 속도 ${mark.limit}` : '고정식 카메라를 넣었습니다. 그룹 모두에게 보입니다');
    return mark.id;
  };
  const markSection = (p) => { setCams(true); shareMine('pins', (mine) => addPin(mine, { id: p.id || crypto.randomUUID(), name: '구간단속', kind: SECTION, lat: p.lat, lng: p.lng, at: Date.now(), limit: p.limit, sec: p.sec }), `구간단속 ${(p.sec.len / 1000).toFixed(1)}km, 제한 속도 ${p.limit}. 그룹 모두에게 보입니다`); };
  const dropTrap = (t) => shareMine('pins', (mine) => addPin(mine, { ...t, at: Date.now(), off: true }), `${t.name}, 지도에서 뺐습니다`);
  const markGone = (p, back = false) => shareMine('gone', (mine) => addGone(mine, { name: (p.raw || p.name).slice(0, 80), ...stamp(p), ...(back && { back }) }), back ? `${p.name}, 다시 보입니다` : '지도에서 뺐습니다. 설정에서 되돌릴 수 있습니다');
  // 지금 뭐 해
  const [mooding, setMooding] = useState(false);
  const pickMood = async (mood) => {
    setMooding(false);
    try {
      await settle(store.setMood(gid, uid, mood && { id: mood.id, at: Date.now() }), 6000);
      toast(mood ? `‘${mood.label}’로 바꿨습니다` : '상태를 지웠습니다');
    } catch {
      toast('바꾸지 못했습니다. 다시 눌러 주세요.');
    }
  };
  // 도착했거나 오래된 내 '가는 중'은 치운다
  const myself = members.find((m) => m.id === uid);
  const tripOver = Boolean(myself?.trip && liveLocations[uid] && !activeTrips([myself], liveLocations, now).length);
  useEffect(() => { if (tripOver) store.setTrip(gid, uid, null).catch(() => {}); }, [tripOver, store, gid, uid]);

  const mySos = sosList.find((x) => x.id === uid);
  const [sosStatus, setSosStatus] = useState('sent');
  const sendSos = async () => {
    const at = Date.now();
    const last = liveLocations[uid] || locationService.getLast();
    const lastAt = last?.updatedAt || last?.time || 0;
    setSosStatus('sending');
    // 위치를 기다리지 않고 먼저 알린 뒤, 정확한 위치를 찾으면 덧붙인다
    const sending = store.sendSos(gid, uid, { at, nickname: group.nickname, lat: last?.lat ?? null, lng: last?.lng ?? null, locAt: lastAt || null });
    store.addEvent(gid, { type: 'sos', uid, nickname: group.nickname, at }).catch(() => {});
    if (at - lastAt > 30_000) {
      locationService.getCurrent().then((f) => f && store.updateSos(gid, uid, { lat: f.lat, lng: f.lng, locAt: Date.now() })).catch(() => {});
    }
    sending.then(() => setSosStatus('sent')).catch(() => {});
    try {
      if ((await settle(sending, 8000)) === 'queued') setSosStatus((v) => (v === 'sending' ? 'queued' : v));
    } catch {
      toast('SOS를 보내지 못했습니다. 바로 전화하세요.');
    }
  };
  const clearSos = async () => {
    try {
      await store.clearSos(gid, uid);
      await store.addEvent(gid, { type: 'sosEnd', uid, nickname: group.nickname, at: Date.now() });
    } catch {
      toast('해제하지 못했습니다. 다시 눌러 주세요.');
    }
  };

  const addMemory = async (place, m) => {
    await store.addMemory(gid, { ...m, placeId: place.id, placeName: place.name, uid, nickname: group.nickname, at: Date.now() });
    toast('추억을 남겼습니다');
  };
  const deleteMemory = async () => {
    try {
      await store.deleteMemory(gid, memory);
      setMemory(null);
      toast('추억을 삭제했습니다');
    } catch {
      toast('삭제하지 못했습니다. 다시 눌러 주세요.');
    }
  };

  const setDraft = (d) => {
    const next = d && { name: '', kind: 'etc', radius: RADIUS.initial, notify: true, ...d };
    if (next && !draft && next.step !== 'spot') setFocus({ lat: next.lat, lng: next.lng, zoom: 16 });
    setDraftState(next);
  };
  const editPlace = (p) => { setTab('map'); setDraft(p); };
  // [지도] 단추: 어디에 있든 지도로 와서 내 자리를 보여 준다
  const [goMe, setGoMe] = useState(false);
  const showMe = () => {
    setTab('map');
    setDraftState(null);
    setSelected(null);
    setView({ scratch: false });
    setGoMe(true);
  };
  const showPerson = (id) => {
    setView({ scratch: false });
    setSelected(id);
    const loc = locations[id];
    // 상세 창이 열린 높이에 맞춰 이동하도록 한 박자 뒤에
    if (loc) setTimeout(() => setFocus({ lat: loc.lat, lng: loc.lng, ...closeUp(loc), who: id }), 60);
  };
  useEffect(() => { onFaces(gid, members); }, [gid, members, onFaces]);
  // 위쪽 소식 띠를 눌렀다
  const opened = useRef(0);
  useEffect(() => {
    const m = opening && opening.key !== opened.current && members.find((x) => x.id === opening.uid);
    if (!m) return;
    opened.current = opening.key;
    if (opening.talk) setQuick(m);
    else { setTab('map'); showSpot(m.id); }
  }, [opening?.key, members]); // eslint-disable-line react-hooks/exhaustive-deps
  // 가족 목록에서 고르면 지도에서 그 사람 자리만 보여 준다. 자세한 안내는 지도에서 얼굴을 누르면 열린다
  const showSpot = (id) => {
    const loc = locations[id];
    if (!loc) { showPerson(id); return; }   // 위치가 아직 없는 사람은 왜 없는지 안내 창으로 알려 준다
    if (id === uid) { showMe(); return; }
    setView({ scratch: false });
    setSelected(null);
    setTimeout(() => setFocus({ lat: loc.lat, lng: loc.lng, ...closeUp(loc), who: id }), 60);
  };
  // '지도에 표시만'은 장소가 아니라 내 프로필에 붙여 둔다. 그래서 도착 알림에 걸리지 않는다
  const putPin = (g, pin) => settle(store.updateProfile(uid, g, { pins: addPin(groups.find((x) => x.id === g)?.pins, pin) }), 6000);
  const dropPin = (g) => putPin(g, { id: draft.pinId, name: draft.name.trim() || '이름 없음', kind: draft.kind, ...stamp(draft), off: true });
  const saveDraft = async () => {
    const { id, pinId, name, kind, lat, lng, radius, notify, also = [] } = draft;
    const pin = asPin(draft);
    const place = { name: name.trim(), kind, lat, lng, radius, notify };
    const mark = pin && { id: pinId || crypto.randomUUID(), name: place.name, kind, ...stamp(draft) };
    const put = (g, placeId) => (pin ? putPin(g, mark) : store.savePlace(g, { id: placeId, ...place }));
    await put(gid, id);
    // 장소 ↔ 표시만 으로 바꾼 경우: 새것을 넣은 뒤에 옛것을 뺀다
    if (pin && id) await store.deletePlace(gid, id);
    if (!pin && pinId) await dropPin(gid);
    setDraftState(null);
    const failed = id || pinId ? [] : (await Promise.allSettled(also.map((g) => put(g)))).filter((r) => r.status === 'rejected');
    toast(failed.length ? '이 그룹에만 넣었습니다. 다른 그룹에는 넣지 못했습니다' : id || pinId ? '장소를 수정했습니다' : also.length ? `그룹 ${also.length + 1}곳에 장소를 넣었습니다` : pin ? '지도에 표시했습니다. 그룹 모두에게 보입니다' : '장소를 추가했습니다. 그룹 모두에게 보입니다');
  };
  const deleteDraft = async () => {
    await (draft.pinId ? dropPin(gid) : store.deletePlace(gid, draft.id));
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
  const status = !group.sharing ? (
    <p className="pointer-events-auto w-fit rounded-card bg-card px-4 py-2 text-sm font-semibold">내 위치 공유가 꺼져 있습니다</p>
  ) : gpsError ? (
    <div className="pointer-events-auto max-w-sm rounded-card bg-card p-3 text-sm">
      <p className="font-bold">{gpsError.code === 'denied' ? '위치 권한이 꺼져 있습니다' : '지금 위치를 찾지 못하고 있습니다'}</p>
      <p className="mt-0.5 text-muted">{gpsError.code === 'denied' ? `폰 설정에서 이 ${isNative ? '앱' : '브라우저(앱)'}의 위치를 켠 뒤 다시 시도하세요.` : '창가나 바깥으로 옮기면 잡힐 수 있습니다.'}</p>
      <button type="button" onClick={onRetryGps} className="mt-1 min-h-11 font-bold text-brand underline">다시 시도</button>
    </div>
  ) : null;
  const banner = mySos ? <MySosPanel sos={mySos} status={sosStatus} isDemo={store.isDemo} onClear={clearSos} /> : status;

  return (
    <div className="relative mx-auto h-dvh max-w-lg bg-paper">
      <Curtain ready={members.length > 0 && liveLocations !== NO_SPOTS && places !== NO_PLACES} skip={startInvite} />
      <main className="isolate h-full">
        {tab === 'map' && (
          <MapScreen
            store={store} group={group} groups={groups} uid={uid} members={members} locations={locations} places={places} now={now}
            draft={draft} onDraft={setDraft} onSaveDraft={saveDraft} onDeleteDraft={deleteDraft}
            onSearch={() => setSearching(true)} onSwitch={onSwitch} banner={banner} focus={focus} setFocus={setFocus}
            onAsk={(text) => sendQuick({ id: uid }, text)} goMe={goMe} onWentMe={() => setGoMe(false)} onFamily={() => setFamily(true)} selected={selected} setSelected={setSelected} view={view} setView={setView} sosIds={sosList.map((x) => x.id)} bubbles={bubbles}
            onDays={() => setDaysOpen(true)} onOpenPlace={(p) => setOpenPlaceId(p.id)} onPerson={showPerson} onSettings={() => setTab('settings')} onSend={sendQuick} mode={mode} cams={cams} signs={signs} gone={gone} onGone={markGone} pins={pins} traps={allTraps} secs={secs} onSection={markSection} onTrap={markTrap} onDropTrap={dropTrap} mons={mons} mon={mon} walk={walk} cup={cup} onCup={catchCup} onCupBoard={() => setCupBoard(true)} onGive={giveCup} onCatch={catchMon} onWish={saveWish} onAsk2={saveAnswer} onHit={fightRaid} sat={sat} setSat={setSat} onSos={sendSos} onTrip={() => setTripping(true)} onEndTrip={endTrip} onMood={() => setMooding(true)} onLimit={fixLimit} toast={toast}
          />
        )}
        {tab === 'places' && (
          <PlacesScreen alerts={group.alerts} uid={uid} onSuggest={(p) => { setTab('map'); setDraft(p); }} store={store} groupId={gid} places={places} members={members} locations={locations} now={now} onSearch={() => setSearching(true)}
            onOpenPlace={(p) => setOpenPlaceId(p.id)} onOpenMemory={setMemory}
            onHere={here && (() => { setTab('map'); setDraft({ lat: here.lat, lng: here.lng, step: 'spot', fresh: true }); })}
            onAddMemory={addMemory} here={here} onPickOnMap={() => { const at = here || Object.values(locations)[0] || places[0] || { lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1] }; setTab('map'); setDraft({ lat: at.lat, lng: at.lng, step: 'spot', fresh: true }); }} />
        )}
        {tab === 'history' && <HistoryScreen onAddPlace={(p) => { setTab('map'); setDraft(p); }} store={store} group={group} uid={uid} members={members} places={places} />}
        {tab === 'settings' && (
          <SettingsScreen onDays={() => setDaysOpen(true)} onInvite={() => setInviting(true)} onMeet={onMeet} onCity={onCity} push={push} map={{ at: locations[uid] || places[0] || { lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1] }, cams, setCams, signs, setSigns, mons, setMons, cupOn: Boolean(cupOn), setCup, gone, onBack: (p) => markGone(p, true), sat, setSat, mode, setMode: setModeState, path: view.path, setPath: (path) => setView({ path }) }} store={store} uid={uid} group={group} info={info} members={members} toast={toast} groups={groups} always={{ step: always.step, open: () => setGuide(true) }} onPick={onPick} onForm={onForm} onForgetVisited={onForgetVisited} onLeaving={(v) => { leaving.current = v; }}
            wake={wake} setWake={(v) => { setWakeState(v); write('kkiri.wake', v ? '1' : '0'); }} />
        )}
      </main>
      {guide && always.step && always.step !== 'done' && <AlwaysGuide {...always} onClose={closeGuide} />}
      {inviting && <InviteSheet members={members} demo={store.isDemo} group={group} code={info?.inviteCode || ''} toast={toast} onClose={() => { setInviting(false); onInvited(); }} />}
      {rare && <RareCard got={rare} onClose={() => setRare(null)} />}
      {!rare && prizes[0] && locations[uid]?.status !== 'vehicle' && <PrizeCard key={prizes[0].n || prizes[0].boss?.id || prizes[0].step.id} prize={prizes[0]} onClose={() => setPrizes((l) => l.slice(1))} />}
      <WishOpen gid={gid} members={members} now={now} />
      {daysOpen && <DaysSheet members={members} uid={uid} now={now} onAdd={(d) => saveMine({ days: addDay(mineNow?.days, d) }, '기념일을 적었습니다')} onDrop={(id) => saveMine({ days: dropDay(mineNow?.days, id) }, '지웠습니다')} onClose={() => setDaysOpen(false)} />}
      <YangNews gid={gid} members={members} uid={uid} mon={mon} now={now} quiet={daysOpen || !locations[uid] || locations[uid].status === 'vehicle' || rare || cupGot || prizes.length > 0} />
      {cup && <CupNews gid={gid} cup={cup} uid={uid} quiet={daysOpen || !locations[uid] || locations[uid].status === 'vehicle' || rare || cupGot || prizes.length > 0} />}
      {cupGot && <CupGot got={cupGot} onBoard={() => { setCupGot(null); setCupBoard(true); }} onClose={() => setCupGot(null)} />}
      {cup && cupBoard && <CupBoard cup={cup} uid={uid} me={locations[uid]} now={now} onGive={giveCup} onFind={mons && ((c) => { setCupBoard(false); setSelected(null); setTab('map'); const at = locations[uid]; setFocus({ bounds: [[at.lat, at.lng], [c.lat, c.lng]] }); })} onClose={() => setCupBoard(false)} />}
      <DayParty gid={gid} members={members} now={now} quiet={daysOpen || !locations[uid] || locations[uid].status === 'vehicle'} />
      {arrival && <CityCard key={arrival.id} member={members.find((m) => m.id === arrival.uid)} {...arrival} />}
      <BottomNav tab={tab} onTab={setTab} onMap={showMe} />
      {family && (
        <FamilySheet members={members} locations={locations} places={places} now={now} uid={uid} onClose={() => setFamily(false)}
          onPick={(id) => { setFamily(false); showSpot(id); }} onQuick={(m) => { setFamily(false); setQuick(m); }}
          onSendAll={(text) => { setFamily(false); sendQuick(members.find((m) => m.id === uid), text); }}
          onInvite={() => { setFamily(false); setInviting(true); }}
          onAll={() => { setFamily(false); setSelected(null); setView({ scratch: false }); setFocus({ stay: true, bounds: members.map((m) => locations[m.id]).filter(Boolean).map((l) => [l.lat, l.lng]) }); }} />
      )}
      {openPlace && (
        <PlaceSheet store={store} groupId={gid} place={openPlace} uid={uid} members={members} alerts={group.alerts}
          onAlert={(a) => store.setAlert(uid, gid, openPlace.id, a).catch(() => toast('알림 설정을 저장하지 못했습니다. 다시 눌러 주세요.'))} people={peopleAt(openPlace, members, locations, places, now)}
          onAdd={addMemory} onOpenMemory={setMemory} onClose={() => setOpenPlaceId(null)}
          onEdit={() => { setOpenPlaceId(null); editPlace(openPlace); }}
          onShowMap={() => { setOpenPlaceId(null); setTab('map'); setSelected(null); setFocus({ lat: openPlace.lat, lng: openPlace.lng, zoom: 16 }); }} />
      )}
      {memory && <MemoryViewer memory={memory} mine={memory.uid === uid} groupId={gid} toast={toast} canDelete={memory.uid === uid || info?.ownerUid === uid} onDelete={deleteMemory} onClose={() => setMemory(null)} />}
      {quick && <QuickSheet to={quick.id === uid ? null : quick} onSend={(text) => sendQuick(quick, text)} onClose={() => setQuick(null)} />}
      {mooding && <MoodSheet current={activeMood(myself, now)} onPick={pickMood} onClose={() => setMooding(false)} />}
      {tripping && <TripSheet uid={uid} me={locations[uid]} places={places} members={members} locations={locations} onStart={startTrip} onClose={() => setTripping(false)} />}
      {searching && (
        <SearchSheet near={here} onClose={() => setSearching(false)} onPickOnMap={() => { const at = here || places[0] || { lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1] }; setSearching(false); setTab('map'); setDraft({ lat: at.lat, lng: at.lng, step: 'spot', fresh: true }); }}
          onPick={(r) => { setSearching(false); setTab('map'); setDraft({ name: r.name.slice(0, 20), lat: r.lat, lng: r.lng }); }} />
      )}
    </div>
  );
}
