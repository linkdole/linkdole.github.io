import { Compass, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import LeafletMap from '../components/LeafletMap.jsx';
import PersonPanel from '../components/PersonPanel.jsx';
import PlaceForm from '../components/PlaceForm.jsx';
import SpotPanel from '../components/SpotPanel.jsx';
import DexSheet from '../components/DexSheet.jsx';
import PlaySheet from '../components/PlaySheet.jsx';
import { CupChip } from '../components/Cup.jsx';
import { raidState, todo } from '../services/play.js';
import { besideMe, hiddenWhy, isNewYear, miss, readMon, reachOf, ruleOf, tooFast } from '../services/monsters.js';
import { familyQuiz, pickQuiz } from '../services/quiz.js';
import BossQuiz from '../components/BossQuiz.jsx';
import { cruiseZoom } from '../components/Compass.jsx';
import { FIXED, SECTION } from '../services/pins.js';
import { encode } from '../services/sectionMath.js';
import { findSection } from '../services/sectionRoute.js';
import TrapPanel, { FixedPanel, SectionPanel } from '../components/TrapPanel.jsx';
import CameraAhead from '../components/CameraAhead.jsx';
import LimitSheet from '../components/LimitSheet.jsx';
import PoiPanel from '../components/PoiPanel.jsx';
import NightsPanel from '../components/NightsPanel.jsx';
import ScratchPanel from '../components/ScratchPanel.jsx';
import { SosButton } from '../components/Sos.jsx';
import { TripCard, activeTrips } from '../components/Trip.jsx';
import UpdateNote from '../components/UpdateNote.jsx';
import { DayChip } from '../components/FamilyDays.jsx';
import WeatherChip from '../components/WeatherChip.jsx';
import { Avatar, face3d, PicButton } from '../components/ui.jsx';
import { useLive } from '../hooks/useLive.js';
import { usePlayNews } from '../hooks/usePlayNews.js';
import { statusBar } from '../native/bridge.js';
import { cellsAround, exploredPercent } from '../services/insights.js';
import { poiPlaceKind } from '../services/poi.js';
import { kindFromName } from '../config.js';
import { roadToFix, setFamilyLimits } from '../services/roadLimit.js';
import { flatNights, groupNights } from '../services/nights.js';
import { dayKey } from '../services/time.js';

const shadow = 'shadow-lg shadow-deep/20';
const lift = 'shadow-[0_5px_12px_rgb(43_24_51/0.42)]'; // 입체 단추는 지도에서 떠 보이게

export default function MapScreen({
  store, group, groups, uid, members, locations, places, now, draft, onDraft, onSaveDraft, onDeleteDraft, onSearch, onSwitch, banner, focus, setFocus,
  goMe, onWentMe, onFamily, onDays, selected, setSelected, view, setView, mode, cams, signs, gone, onGone, pins, traps, secs, onSection, onTrap, onDropTrap, mons, mon, walk, cup, onCup, onCupBoard, onGive, onCatch, onWish, onAsk2, onHit, sat, setSat, sosIds, bubbles, onOpenPlace, onPerson, onSettings, onSend, onSos, onTrip, onEndTrip, onMood, onAsk, onLimit, toast,
}) {
  const today = dayKey(now);
  const points = useLive((cb) => (selected ? store.subscribeDayTrack(group.id, selected, today, cb) : () => {}), [], [group.id, selected, today]);
  const visited = useLive((cb) => (view.scratch ? store.subscribeVisited(group.id, cb) : () => {}), {}, [group.id, view.scratch]);
  const member = members.find((m) => m.id === selected);
  // 가족이 고친 제한 속도. 얼굴을 그리기 전에 넣어 둔다
  useMemo(() => setFamilyLimits(members), [members]);
  const [limiting, setLimiting] = useState(null);
  const [town, setTown] = useState('');
  const [poi, setPoi] = useState(null);
  const [trapId, setTrapId] = useState(null);
  const trap = cams && [...traps, ...secs].find((t) => t.id === trapId);
  // 새 구간단속: 시작점을 찍고(draft.secFrom), 끝점을 찍으면 도로를 따라 잇는다
  const [found, setFound] = useState(null);
  const endSection = async () => {
    const [from, to, was] = [draft.secFrom, { lat: draft.lat, lng: draft.lng }, draft];
    onDraft({ ...was, busy: true });
    let r = null;
    try { r = await findSection(from, to); } catch { toast('도로 자료를 받지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요'); onDraft({ ...was, busy: false }); return; }
    if (!r || r.len < 300) { toast(r ? '시작과 끝이 너무 가깝습니다' : '도로로 이어지지 않습니다. 차가 가는 방향 순서로 도로 위에 찍어 주세요'); onDraft({ ...was, busy: false }); return; }
    onDraft(null); setFound({ from, ...r });
    setTimeout(() => setFocus({ stay: true, room: 36, bounds: r.pts.map((p) => [p.lat, p.lng]) }), 80);
  };
  const newSec = draft?.secFrom ? { from: draft.secFrom } : found;
  const [who, setWho] = useState(null);

  // 한 사람을 고르면 그 사람 색, 아니면 가족 전체를 한 가지 색으로 합친다
  const scratch = useMemo(() => {
    const one = members.find((m) => m.id === who);
    const cells = one ? visited[one.id] || [] : [...new Set(members.flatMap((m) => visited[m.id] || []))];
    return { color: one?.color || '#D9691F', cells };
  }, [who, members, visited]);

  // 잔 곳: 다녀온 동네 단추 안에서 고른다
  const [nightly, setNightly] = useState(false);
  const showNights = view.scratch && nightly;
  const slept = useLive((cb) => (showNights ? store.subscribeNights(group.id, cb) : () => {}), null, [group.id, showNights]);
  const nights = useMemo(() => (slept ? groupNights(flatNights(slept, who ? [who] : members.map((m) => m.id)), places) : []), [slept, who, members, places]);
  const lay = nights.map((g) => g.id).sort().join();
  useEffect(() => {
    if (!showNights || !nights.length) return undefined;
    const t = setTimeout(() => setFocus({ stay: true, room: 36, bounds: nights.map((g) => [g.lat, g.lng]) }), 80);   // 아래 창 높이가 정해진 뒤에
    return () => clearTimeout(t);
  }, [showNights, lay]); // eslint-disable-line react-hooks/exhaustive-deps

  const trips = activeTrips(members, locations, now);
  // 집 둘레 3km 를 얼마나 다녔는지
  const home = places.find((p) => p.kind === 'home');
  const around = useMemo(() => (view.scratch && home ? cellsAround(home) : null), [view.scratch, home]);
  const percent = around ? exploredPercent(scratch.cells, around) : null;

  const bottom = useRef(null);
  const [offsetY, setOffsetY] = useState(230);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setOffsetY(Math.round(e.target.getBoundingClientRect().height)));
    ro.observe(bottom.current);
    return () => ro.disconnect();
  }, []);

  const [aim, setAim] = useState('off');
  const aimKey = useRef(null);
  const live = members.filter((m) => locations[m.id]);
  // 지도를 손으로 옮기면 잠시 따라가지 않는다. 그 뒤에도 차로 가고 있으면 저절로 다시 따라간다
  const restUntil = useRef(0);
  const [chasing, setChasing] = useState(true);
  // 고른 가족은 안내 창을 닫은 뒤에도 계속 따라간다. 손으로 밀면 멈추고, 단추를 누르면 다시 그 사람에게 간다
  const [watch, setWatch] = useState(null);
  const watched = !view.scratch && locations[watch] ? members.find((m) => m.id === watch) : null;
  useEffect(() => { if (selected) { setChasing(true); setWatch(selected === uid ? null : selected); } }, [selected, uid]);
  // who: 가족 목록에서 고른 사람. 안내 창 없이 자리만 보여 주고 따라간다. 얼굴을 누르면 안내 창이 열린다
  useEffect(() => { if (focus) { setChasing(Boolean(focus.who)); if (focus.who) { setPoi(null); setWatch(focus.who === uid ? null : focus.who); } } }, [focus?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const chaseId = !draft && chasing ? (member || watched)?.id : null;
  // 안내 창을 닫으면 위로 비켜 있던 얼굴을 다시 가운데로
  const eye = useRef({});
  eye.current = { id: !draft && chasing ? watched?.id : null, at: locations[watch], selected };
  const shut = useRef(null);
  useEffect(() => {
    const was = shut.current;
    shut.current = selected;
    if (!was || selected) return undefined;
    const t = setTimeout(() => { const { id, at, selected: open } = eye.current; if (id === was && !open && at) setFocus({ lat: at.lat, lng: at.lng, who: id }); }, 120);
    return () => clearTimeout(t);
  }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps
  const onDrag = () => { restUntil.current = Date.now() + 20_000; setChasing(false); };
  const goAll = () => {
    setSelected(null);
    if (live.length) setFocus({ bounds: live.map((m) => [locations[m.id].lat, locations[m.id].lng]) });
  };
  // 그룹에 들어온 뒤 첫 위치가 오면 한 번만 전체 보기
  const fitted = useRef(false);
  useEffect(() => {
    if (draft) fitted.current = true;
    if (!fitted.current && live.length) {
      fitted.current = true;
      // 차로 이동하는 중에 열었으면 나를 따라가는 화면으로 시작한다
      const me = locations[uid];
      if (!focus && me?.status === 'vehicle' && now - me.updatedAt < 60_000) { aimKey.current = 'next'; setAim('me'); setFocus({ lat: me.lat, lng: me.lng, zoom: cruiseZoom() }); }
      else if (!focus) { aimKey.current = 'next'; goAll(); }
    }
  });

  // 내 위치 단추: 한 번 누르면 내 자리, 한 번 더 누르면 나침반, 또 누르면 북쪽이 위로
  const onAim = () => {
    if (watched) {
      const at = locations[watch];
      if (!chasing) setFocus({ lat: at.lat, lng: at.lng, who: watch });
      else setAim(aim === 'compass' ? 'off' : 'compass');
      return;
    }
    const me = locations[uid];
    restUntil.current = 0;
    if (!me) { toast('내 위치를 아직 찾지 못했습니다'); return; }
    if (aim === 'me') { setAim('compass'); return; }
    if (aim === 'off') { aimKey.current = 'next'; setFocus({ lat: me.lat, lng: me.lng }); }
    setAim('me');
  };
  // 사람을 고르거나 다른 곳으로 옮겨 가면 따라가기를 멈춘다
  const opened = useRef(false);
  useEffect(() => {
    if (!opened.current) {
      opened.current = true;
      if (focus) restUntil.current = Date.now() + 20_000;   // 다른 화면에서 자리를 보러 온 경우
      return;
    }
    if (aimKey.current === 'next') aimKey.current = null;
    else { setAim('off'); restUntil.current = focus?.stay ? Infinity : Math.max(restUntil.current, Date.now() + 20_000); }   // stay: 한눈에 보기는 다시 부를 때까지 그대로 둔다
  }, [focus?.key, selected, Boolean(draft), view.scratch]); // eslint-disable-line react-hooks/exhaustive-deps
  // 다른 화면에서 [지도]로 돌아온 경우: 날아가지 않고 처음부터 내 자리에서 연다. 느린 폰에서는 날아가는 동안 얼굴이 떨려 보인다
  const [start] = useState(() => { const me = goMe && locations[uid]; return me ? { lat: me.lat, lng: me.lng, zoom: me.status === 'vehicle' ? cruiseZoom() : 16 } : null; });
  const born = useRef(Date.now());
  // 아래 [지도] 단추: 내 자리로. (위의 '따라가기를 멈춘다'보다 뒤에 있어야 한다)
  useEffect(() => {
    if (!goMe) return;
    onWentMe();
    setWatch(null);
    const me = locations[uid];
    if (!me) { toast('내 위치를 아직 찾지 못했습니다'); return; }
    restUntil.current = 0;
    aimKey.current = 'next';
    const instant = Boolean(start) && Date.now() - born.current < 1000;
    setTimeout(() => setFocus({ lat: me.lat, lng: me.lng, zoom: me.status === 'vehicle' ? cruiseZoom() : 16, instant }), 60);   // 열려 있던 창이 닫힌 높이에 맞춘다
    setAim('me');
  }, [goMe]); // eslint-disable-line react-hooks/exhaustive-deps
  // 차로 이동하는 동안에는 나침반을 켜지 않아도 지도가 나를 따라온다
  const mine = locations[uid];
  // 몬스터: 10km/h 이상이면 보이기만 하고, 밤이면 쉰다
  const [dex, setDex] = useState(false);
  const [play, setPlay] = useState(false);
  const due = todo(members, uid, now);
  const heard = usePlayNews(group.id, members, uid, now);
  const why = hiddenWhy(mine, now);
  const ride = tooFast(mine, now);
  // 신호에 잠깐 선 것은 계속 달리는 것으로 본다
  const drove = useRef(0);
  if (mine?.status === 'vehicle' && now - mine.updatedAt < 30_000) drove.current = now;
  const cruise = now - drove.current < 60_000;
  // 새로 차를 타고 나서면, 멀리 보던 화면(컵 보기·모두 보기)은 끝난 것이다. 다시 나를 따라간다
  useEffect(() => { if (cruise) restUntil.current = 0; }, [cruise]);
  const told = useRef(0);
  const tellFar = (text) => { if (Date.now() - told.current > 2500) { told.current = Date.now(); toast(text); } }; // 여러 번 눌러도 안내는 하나만
  const bag = readMon(mon, now);
  const beside = besideMe(locations, uid, now);
  const runAway = (m, how) => { const [left, rule] = [miss(m.key), ruleOf(m)]; toast(left ? `${m.name}, 도망갔다! ${how || `${rule.ms / 1000}초 안에 ${rule.taps}번.`} 기회 ${left}번 남았어요` : `${m.name}, 놓쳤어요. 멀리 달아났습니다`); };
  // 대장은 힘을 뺀 뒤 문제까지 맞혀야 잡힌다
  const [quiz, setQuiz] = useState(null);
  const startQuiz = (m) => {
    const counts = Object.fromEntries(members.map((x) => [x.id, (x.id === uid ? bag : readMon(x.mon, now)).n]));
    setQuiz({ boss: m, list: pickQuiz(ruleOf(m).quiz, { family: familyQuiz({ members, uid, locations, counts, now }), newYear: isNewYear(now) }) });
  };
  useEffect(() => {
    if (aim !== 'off' || selected || watched || draft || view.scratch || mine?.status !== 'vehicle' || Date.now() - mine.updatedAt > 30_000 || Date.now() < restUntil.current) return;
    aimKey.current = 'next';
    setFocus({ lat: mine.lat, lng: mine.lng, zoom: cruiseZoom() });
    setAim('me');
  }, [mine?.lat, mine?.lng, now]); // eslint-disable-line react-hooks/exhaustive-deps

  // 어두운 지도 위에서는 폰 맨 위 시계·배터리를 흰색으로
  const dark = sat || mode === 'night';
  useEffect(() => { statusBar(dark); return () => statusBar(false); }, [dark]);

  // 관광지·식당·우리 가게를 누르면 아래에 안내를 띄우고 그 자리를 보여 준다
  // 고치는 중인 것은 끌 수 있는 그림으로 따로 그린다
  const shownPins = useMemo(() => (draft?.pinId ? pins.filter((p) => p.id !== draft.pinId) : pins), [pins, draft?.pinId]);
  const openPoi = (p) => {
    if (draft) return;
    setSelected(null);
    setTrapId(null);
    setPoi(p);
    setTimeout(() => setFocus({ lat: p.lat, lng: p.lng }), 80);
  };
  useEffect(() => { if (selected || view.scratch || draft || goMe) { setPoi(null); setTrapId(null); } }, [selected, view.scratch, Boolean(draft), goMe]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleScratch = () => {
    setWho(null);
    setNightly(false);
    if (!view.scratch) goAll();
    setView({ scratch: !view.scratch });
  };
  return (
    <div className="hero-map relative h-full overflow-hidden" style={{ '--dock': `${offsetY}px` }}>
      {limiting && <LimitSheet road={limiting} onClose={() => setLimiting(null)} onPick={(n) => { setLimiting(null); onLimit(limiting, n); }} />}
      {quiz && <BossQuiz key={quiz.boss.key} {...quiz} onWin={() => { setQuiz(null); onCatch(quiz.boss); }} onLose={() => { setQuiz(null); runAway(quiz.boss, '문제를 못 맞혔어요.'); }} />}
      {play && <PlaySheet cup={cup} onGive={onGive} members={members} uid={uid} mon={mon} now={now} onWish={onWish} onAsk={onAsk2} onHit={onHit} onClose={() => setPlay(false)} />}
      {dex && <DexSheet walk={walk} group={group} won={raidState(members, now).won} members={members} uid={uid} mon={mon} me={mine} why={why || (ride ? '달릴 때는 구경만 할 수 있어요. 걸으면서 잡아요' : null)} now={now} onClose={() => setDex(false)} />}
      <LeafletMap
        members={members} locations={locations} places={places} now={now} mode={mode} cams={cams} signs={signs} gone={gone} mons={mons && !why ? { cups: Boolean(cup?.mine.rest), got: cup ? [...bag.got, ...cup.mine.got] : bag.got, ride, alone: !beside.length, onCatch: (m) => (m.boss ? startQuiz(m) : m.cup ? onCup(m) : onCatch(m)), onMiss: runAway, onFar: (m) => tellFar(ride ? `${m.name}, 걸으면서 잡아요` : m.boss && !m.solo && m.m <= reachOf(m, now) ? `${m.name}, 가족 둘이 모여야 잡혀요. 가족을 불러 보세요` : m.boss && !m.solo ? `${m.name}까지 ${Math.round(m.m / 10) * 10}m. 가족과 함께 가야 잡혀요` : `${m.name}까지 ${Math.round(m.m / 10) * 10}m. ${reachOf(m, now)}m 안으로 가면 잡을 수 있어요`) } : null}
        pins={shownPins} traps={traps} newSec={newSec} sat={sat}
        onTrap={(t) => { const at = t.pts?.[0] || t; setSelected(null); setPoi(null); setTrapId(t.id); setTimeout(() => setFocus({ lat: at.lat, lng: at.lng }), 80); }}
        onSatFail={() => { setSat(false); toast('위성 사진을 불러오지 못해 지도로 바꿨습니다'); }}
        trips={view.scratch ? [] : trips}
        track={view.path && member && points.length > 1 ? { points, color: member.color } : null}
        scratch={view.scratch && !nightly ? scratch : null} nights={showNights ? nights : null} onNight={(g) => setFocus({ lat: g.lat, lng: g.lng, zoom: 15 })} sosIds={sosIds} bubbles={bubbles}
        draft={draft} focus={focus} selectedId={selected} offsetY={offsetY}
        onSelectMember={onPerson}
        onSign={(id) => setLimiting(roadToFix(id, locations[id], now))}
        onSelectPlace={(p) => !draft && onOpenPlace(p)}
        onTap={() => { setSelected(null); setPoi(null); setTrapId(null); }}
        onLongPress={(p) => draft?.step !== 'spot' && onDraft(draft ? { ...draft, ...p } : { ...p, step: 'spot', fresh: true })}
        onSpot={({ name, ...p }) => onDraft({ ...draft, ...p, ...(!draft.id && !draft.pinId && { name: name ?? (draft.autoName ? '' : draft.name), autoName: Boolean(name), ...(name && (draft.kind === 'etc' || draft.autoKind) && { kind: kindFromName(name) || 'etc', autoKind: true }) }) })}
        chase={chaseId && locations[chaseId]?.status !== 'still' ? chaseId : null} aimId={watched ? watch : uid} nearId={chaseId} onDrag={onDrag}
        onDraftMove={(p) => onDraft({ ...draft, ...p })}
        onPlaceName={setTown} onPoi={openPoi} pick={draft || member ? null : poi}
        start={start} meId={uid} cruise={cruise} aim={aim} setAim={setAim} toast={toast}
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-[1000] px-3 pt-[calc(12px+env(safe-area-inset-top))]">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col items-start gap-1.5">
            {town && <h1 key={town} className={`town max-w-full truncate px-1.5 ${sat ? 'night' : mode}`}>{town}</h1>}
            <div className="flex max-w-full items-center gap-1.5">
            {store.isDemo && <span className={`flex h-11 shrink-0 items-center rounded-full bg-accent px-3.5 text-[14px] font-bold text-ink ${shadow}`}>체험</span>}
            <WeatherChip at={locations[uid] || live.map((m) => locations[m.id])[0]} now={now} className={shadow} />
            </div>
            {!draft && !view.scratch && <DayChip members={members} now={now} onOpen={onDays} className={shadow} />}
            {!draft && !view.scratch && cup && <CupChip me={mine} cup={cup} hunt={mons && !why} ride={ride} now={now} tone={sat ? 'night' : mode} onOpen={onCupBoard} />}
            {!draft && cams && <CameraAhead loc={locations[uid]} now={now} traps={traps} className={shadow} />}
            {!draft && banner}
            <UpdateNote />
          </div>
          <div className="pointer-events-auto relative flex shrink-0 flex-col items-center gap-2 short:gap-1.5">
            {/* 다른 단추 사이에 두면 잘못 누르기 쉬워 맨 위에 따로 둔다 */}
            {!sosIds.includes(uid) && !draft && <div className="mb-1.5"><SosButton onSend={onSos} isDemo={store.isDemo} /></div>}
            <PicButton pic="set" className={lift} label="설정" onClick={onSettings} />
            <PicButton pic="find" className={lift} label="장소 검색" onClick={onSearch} />
            <PicButton pic="hex" className={lift} label={view.scratch ? '다녀온 동네 숨기기' : '다녀온 동네 보기'} active={view.scratch} aria-pressed={view.scratch} onClick={toggleScratch} />
            <PicButton pic="us" className={lift} label="우리 가족" onClick={onFamily} />
          </div>
        </div>
      </div>

      <div ref={bottom} className={`absolute inset-x-0 bottom-0 z-[1000] pb-[calc(104px+env(safe-area-inset-bottom))] ${draft ? '' : 'pointer-events-none'}`}>
        {draft ? (
          <div className={`sheet-in mx-2 overflow-hidden rounded-[28px] ${shadow}`}>
            {draft.step === 'spot' ? (
              <SpotPanel draft={draft} demo={store.isDemo} me={mine} onJump={(jump) => onDraft({ ...draft, jump })} onCancel={() => onDraft(null)}
                onTrap={!draft.id && !draft.pinId ? (kind) => { if (kind === SECTION) { onDraft({ ...draft, secFrom: { lat: draft.lat, lng: draft.lng }, name: '' }); return; } const id = onTrap({ lat: draft.lat, lng: draft.lng, kind }); onDraft(null); if (kind === FIXED) setTrapId(id); } : null}
                onSectionEnd={endSection}
                onDone={() => {
                  onDraft({ ...draft, step: null, jump: null, near: null });
                  setTimeout(() => setFocus({ lat: draft.lat, lng: draft.lng, zoom: 16.5 }), 80);
                }} />
            ) : <PlaceForm key={draft.id || draft.pinId || 'new'} draft={draft} others={groups.filter((g) => g.id !== group.id)} onChange={(patch) => onDraft({ ...draft, ...patch })} onSave={onSaveDraft} onDelete={onDeleteDraft} onCancel={() => onDraft(null)} />}
          </div>
        ) : (
          <>
            {!view.scratch && !member && !poi && !trap && !found && (
              <div className="flex flex-col items-center gap-2 pb-2">
                {/* 단추 줄은 띄워 둔다. 높이에 넣으면 내 자리가 화면 위로 밀린다 */}
                <div className="relative flex min-h-[52px] w-full flex-col justify-end gap-2 pr-[76px] pl-3">
                  {trips.slice(0, 2).map((t) => <TripCard key={t.member.id} item={t} isMe={t.member.id === uid} onEnd={onEndTrip} onShow={() => setFocus({ bounds: [[locations[t.member.id].lat, locations[t.member.id].lng], [t.goal.lat, t.goal.lng]] })} />)}
                  {!places.length && <p className="rounded-md bg-deep px-3 py-1.5 text-[13px] font-semibold text-white">아래 ‘장소’에서 집부터 등록해 보세요</p>}
                  {watched && <span className="h-[56px] shrink-0" />}
                  {watched && ( /* '지도' 단추 바로 위 한가운데 */
                    <div className={`pointer-events-auto absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full bg-card ${shadow}`}>
                      <button type="button" aria-label={`${watched.nickname} ${chasing ? '보는 중' : '다시 보기'}`} onClick={() => onPerson(watch)} className={`grid size-[52px] place-items-center transition-opacity ${chasing ? '' : 'opacity-45'}`}><Avatar member={watched} size={44} /></button>
                      <button type="button" aria-label={`${watched.nickname} 그만 보기`} onClick={() => { setWatch(null); setAim('off'); }} className="absolute -top-[22px] -right-[26px] grid size-11 place-items-center"><span className="grid size-6 place-items-center rounded-full border-2 border-white bg-deep text-white"><X size={13} strokeWidth={3} /></span></button>
                    </div>
                  )}
                  <div className="absolute right-3 bottom-0 flex flex-col items-end gap-2.5 short:gap-[7px]">
                    <button type="button" onClick={onSwitch} aria-label={`그룹 바꾸기, 지금 ${group.name}`} className={`pointer-events-auto relative btn-side size-[50px] rounded-full text-white transition-transform active:scale-90 ${shadow}`} style={face3d('home')}>
                      <span className="absolute inset-x-[1px] bottom-[7px] truncate text-center text-[10.5px] leading-[14px] font-bold">{group.name}</span>
                    </button>
                    <button type="button" onClick={() => setPlay(true)} aria-label={`다 같이 하기${due.count ? `, 할 것 ${due.count}개` : ''}`} className={`pointer-events-auto play-pill relative btn-wide flex h-[50px] min-w-[50px] items-center justify-center rounded-full text-ink transition-transform active:scale-90 ${heard ? 'pill3d max-w-[240px] gap-2 pr-4 pl-3' : ''} ${shadow}`} style={heard ? undefined : face3d('hands')}>
                      {heard && <img src="./btn/heart.webp" alt="" className="h-7 w-auto shrink-0" />}
                      {heard ? <span key={heard} role="status" className="play-news line-clamp-2 min-w-0 text-left text-[13px] leading-4 font-bold text-[#5a2f1c]">{heard}</span> : <span className="absolute inset-x-0 bottom-[7px] text-center text-[10.5px] leading-[14px] font-bold">{due.wish ? '소원' : '다 같이'}</span>}
                      {due.count > 0 && <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[12px] font-bold">{due.count}</span>}
                    </button>
                    {mons && (
                      <button type="button" aria-label={`몬스터 도감, ${bag.kinds}종류`} onClick={() => setDex(true)} className={`pointer-events-auto relative grid btn-side size-[50px] shrink-0 place-items-center rounded-full transition-transform active:scale-90 ${why ? 'opacity-70' : ''} ${shadow}`} style={face3d('blank')}>
                        <img src="./rank/monster.webp" alt="" className="h-[34px] w-auto" />
                        {bag.kinds > 0 && <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[12px] font-bold">{bag.kinds}</span>}
                      </button>
                    )}
                    <button type="button" onClick={onAim} aria-label={watched && !chasing ? `${watched.nickname}에게 가기` : { off: watched ? '나침반 켜기' : '내 위치로', me: '나침반 켜기', compass: '나침반 끄기' }[aim]} className={`pointer-events-auto grid btn-side size-[50px] shrink-0 place-items-center rounded-full text-[#dd6a2c] transition-transform active:scale-90 ${aim === 'off' && !(watched && chasing) ? '' : 'ring-[3px] ring-accent'} ${shadow}`} style={face3d(aim === 'compass' ? 'blank' : 'aim')}>
                      {aim === 'compass' && <Compass size={31} strokeWidth={2.6} />}
                    </button>
                  </div>
                </div>
              </div>
            )}
            {showNights ? (
              <NightsPanel members={members} groups={nights} loaded={slept !== null} who={who} setWho={setWho} lookUp={!store.isDemo} onPick={(g) => setFocus({ stay: true, lat: g.lat, lng: g.lng, zoom: 15 })}
                onTab={() => { setNightly(false); goAll(); }} onClose={toggleScratch} />
            ) : view.scratch ? (
              <ScratchPanel members={members} visited={visited} percent={percent} who={who} setWho={setWho} onTab={() => setNightly(true)} onClose={toggleScratch} />
            ) : member ? (
              <PersonPanel key={member.id} store={store} groupId={group.id} member={member} loc={locations[member.id]} places={places} points={points} now={now} isMe={member.id === uid} self={members.find((m) => m.id === uid)} trip={trips.find((t) => t.member.id === member.id)} onTrip={onTrip} onEndTrip={onEndTrip} me={locations[uid]} onAddHere={(p) => { setSelected(null); onDraft({ ...p, step: 'spot', fresh: true }); }} onMood={onMood} onLimit={setLimiting}
                onSend={(text) => onSend(member, text)} onClose={() => setSelected(null)} toast={toast} />
            ) : found ? (
              <SectionPanel sec={found} limit={found.limit} isNew onClose={() => setFound(null)} onLimit={(limit) => { onSection({ lat: found.from.lat, lng: found.from.lng, limit, sec: { len: found.len, name: found.name.slice(0, 20), roads: found.roads, code: encode(found.pts) } }); setFound(null); }} />
            ) : trap?.kind === SECTION ? (
              <SectionPanel key={trap.id} sec={trap.sec} limit={trap.limit} onLimit={(limit) => { onSection({ ...trap, limit }); setTrapId(null); }} onDrop={() => { onDropTrap(trap); setTrapId(null); }} onClose={() => setTrapId(null)} />
            ) : trap?.kind === FIXED ? (
              <FixedPanel key={trap.id} trap={trap} onLimit={(limit) => { onTrap({ ...trap, limit }); setTrapId(null); }} onDrop={() => { onDropTrap(trap); setTrapId(null); }} onClose={() => setTrapId(null)} />
            ) : trap ? (
              <TrapPanel key={trap.id} trap={trap} now={now} onSeen={() => { onTrap(trap); setTrapId(null); }} onDrop={() => { onDropTrap(trap); setTrapId(null); }} onClose={() => setTrapId(null)} />
            ) : poi ? (
              <PoiPanel key={`${poi.name}${poi.lat}`} poi={poi} me={mine} onClose={() => setPoi(null)} onGone={() => { onGone(poi); setPoi(null); }}
                onEdit={() => { const p = pins.find((x) => x.id === poi.pin); setPoi(null); if (p) onDraft({ pinId: p.id, pin: true, name: p.name, kind: p.kind, lat: p.lat, lng: p.lng }); }}
                onAsk={() => { onAsk(`${poi.name.slice(0, 30)}, 여기 어때?`); setPoi(null); }}
                onSave={() => { setPoi(null); onDraft({ lat: poi.lat, lng: poi.lng, name: poi.name.slice(0, 20), kind: poiPlaceKind(poi) }); }} />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
