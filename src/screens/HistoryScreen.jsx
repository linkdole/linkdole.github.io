import { CalendarHeart, Car, ChevronLeft, ChevronRight, Footprints, MapPin, Plane, Plus } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EmojiText, PlaceIcon } from '../components/Emoji.jsx';
import MonthSheet from '../components/MonthSheet.jsx';
import Replay from '../components/Replay.jsx';
import ToTop from '../components/ToTop.jsx';
import TogetherCard from '../components/TogetherCard.jsx';
import { Avatar, Button, Card, IconButton, Label, TopBar } from '../components/ui.jsx';
import { TRACK_KEEP_DAYS } from '../config.js';
import { useAddress } from '../hooks/useAddress.js';
import { useLive } from '../hooks/useLive.js';
import { isTalk, tidyEvents } from '../services/eventList.js';
import { eventText } from '../services/eventText.js';
import { pathLengthM, splitByGap } from '../services/geo.js';
import { driveSummary, flights, timeline } from '../services/insights.js';
import { monthReady, monthToShow } from '../services/month.js';
import { addDays, clock, dayKey, dayLabel, dayStart } from '../services/time.js';

const DOT = { near: 'bg-leaf', city: 'bg-accent', arrive: 'bg-leaf', leave: 'bg-accent', msg: 'bg-brand', sos: 'bg-danger', sosEnd: 'bg-muted' };

const inputDay = (ms) => dayKey(ms).replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3');
const mins = (ms) => { const m = Math.max(1, Math.round(ms / 60_000)); return m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}`; };

/** 하루를 '머묾'과 '이동' 카드로 */
function TimeItem({ item, demo, onShow, onAddPlace }) {
  const stay = item.type === 'stay';
  const address = useAddress(stay ? item : null, stay && !item.place && !demo);
  const time = `${clock(item.from)} ~ ${item.now ? '지금' : clock(item.to)} (${mins(item.to - item.from)})`;
  return (
    <li className="flex items-center gap-3 border-b border-line py-3 last:border-0">
      <button type="button" onClick={onShow} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className={`grid size-11 shrink-0 place-items-center rounded-full ${stay ? 'bg-paper text-2xl' : item.car || item.type === 'flight' ? 'bg-deep text-white' : 'bg-tint text-brand'}`}>
          {stay ? (item.place ? <PlaceIcon kind={item.place.kind} size={42} /> : <MapPin size={20} className="text-accent" />) : item.type === 'flight' ? <Plane size={21} /> : item.car ? <Car size={21} /> : <Footprints size={20} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">{stay ? item.place?.name || address || '등록하지 않은 곳' : item.type === 'flight' ? `비행기 이동 약 ${Math.round(item.km)}km` : `${item.km.toFixed(1)}km ${item.car ? '차·버스 이동' : '걷기'}`}</span>
          <span className="block truncate text-[13px] text-muted">{time}{!stay && item.car ? ` · 최고 ${item.top}km/h` : ''}</span>
        </span>
      </button>
      {stay && !item.place && <IconButton label="장소로 등록" className="!bg-tint" onClick={() => onAddPlace({ lat: item.lat, lng: item.lng })}><Plus size={20} /></IconButton>}
    </li>
  );
}

/** 최근 7일 운전 요약 */
function DriveCard({ store, gid, member, places, today }) {
  const [week, setWeek] = useState(null);
  useEffect(() => {
    let live = true;
    const days = Array.from({ length: 7 }, (_, i) => dayKey(addDays(today, -i)));
    store.readTracks(gid, member.id, days).then((byDay) => {
      if (live) setWeek(driveSummary(Object.values(byDay).flatMap((points) => timeline(points, places))));
    }).catch(() => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, gid, member.id, today]);
  if (!week?.count) return null;
  return (
    <section className="mt-2 rounded-card bg-deep p-4 text-white">
      <h2 className="text-sm font-bold text-[#F9DFC4]">최근 7일 차·버스 이동</h2>
      <div className="mt-1 grid grid-cols-3 gap-2">
        {[[week.count, '번', '이동'], [week.km.toFixed(week.km < 100 ? 1 : 0), 'km', '거리'], [week.top, 'km/h', '최고 속도']].map(([v, u, l]) => (
          <div key={l}><div className="font-number text-[26px] leading-8">{v}<span className="ml-0.5 font-sans text-xs font-semibold">{u}</span></div><div className="text-xs text-white/75">{l}</div></div>
        ))}
      </div>
    </section>
  );
}

const FEW = 8;
/** 알림 기록: 종류를 고르고, 처음에는 몇 줄만 보여 준다 */
function EventLog({ events, who }) {
  const [kind, setKind] = useState('all');
  const [count, setCount] = useState(FEW);
  const top = useRef(null);
  const mine = (events || []).filter((e) => who === 'all' || e.uid === who || e.to === who);
  const list = tidyEvents(mine).filter((e) => kind === 'all' || isTalk(e) === (kind === 'talk'));
  const left = list.length - count;
  return (
    <section ref={top} className="mt-2 scroll-mt-[calc(72px+env(safe-area-inset-top))] rounded-card bg-card p-4">
      <h2 className="text-sm font-bold">알림 기록</h2>
      <div role="group" aria-label="기록 종류" className="mt-2 grid grid-cols-3 rounded-full bg-paper p-1">
        {[['all', '모두'], ['move', '도착·출발'], ['talk', '한마디']].map(([id, label]) => (
          <button key={id} type="button" aria-pressed={kind === id} onClick={() => { setKind(id); setCount(FEW); }} className={`h-10 rounded-full text-sm font-bold ${kind === id ? 'bg-deep text-white' : ''}`}>{label}</button>
        ))}
      </div>
      {events && !list.length && <p className="pt-3 text-muted">이 날은 남은 기록이 없습니다.</p>}
      <ul>
        {list.slice(0, count).map((e) => (
          <li key={e.id} className="flex items-center gap-2.5 border-b border-line py-2.5 last:border-0">
            <span className={`size-2 shrink-0 rounded-full ${DOT[e.type]}`} />
            <span className={`min-w-0 flex-1 ${e.type === 'sos' ? 'font-bold text-danger' : ''}`}><EmojiText>{eventText({ ...e, nickname: e.names.join(', ') })}</EmojiText></span>
            <time className="shrink-0 text-[13px] font-semibold text-muted">{clock(e.at)}</time>
          </li>
        ))}
      </ul>
      {left > 0 && <Button tone="soft" className="mt-2 w-full" onClick={() => setCount(count + 20)}>{left}개 더 보기</Button>}
      {left <= 0 && count > FEW && <Button tone="soft" className="mt-2 w-full" onClick={() => { setCount(FEW); top.current.scrollIntoView({ block: 'start' }); }}>접기</Button>}
    </section>
  );
}

export default function HistoryScreen({ store, group, uid, members, places, onAddPlace }) {
  const [day, setDay] = useState(() => dayStart(Date.now()));
  const [who, setWho] = useState('all');
  const [focus, setFocus] = useState(null);
  const [month, setMonth] = useState(false);
  const member = members.find((m) => m.id === who);
  const isToday = day === dayStart(Date.now());

  const events = useLive((cb) => store.subscribeEvents(group.id, { from: day, to: addDays(day, 1) }, cb), null, [group.id, day]);
  const track = useLive((cb) => (who === 'all' ? () => {} : store.subscribeDayTrack(group.id, who, dayKey(day), cb)), null, [group.id, who, day]);

  const stats = useMemo(() => {
    const segs = splitByGap(track || []);
    const meters = segs.reduce((n, s) => n + pathLengthM(s), 0);
    const top = Math.max(0, ...(track || []).map((p) => p.v || 0));
    let moving = 0;
    segs.forEach((s) => { for (let i = 1; i < s.length; i++) if (s[i].s !== 'still') moving += s[i].t - s[i - 1].t; });
    return { km: (meters / 1000).toFixed(1), top: Math.round(top), min: Math.round(moving / 60_000) };
  }, [track]);

  const minute = isToday ? Math.floor(Date.now() / 60_000) : 0;
  const items = useMemo(() => [...timeline(track || [], places, minute ? minute * 60_000 : null), ...flights(track || [])].sort((a, b) => a.from - b.from), [track, places, minute]);
  const oldest = addDays(dayStart(Date.now()), -TRACK_KEEP_DAYS);

  const loaded = track !== null;
  useEffect(() => {
    if (track?.length) setFocus({ key: `${who}${day}`, bounds: track.map((p) => [p.lat, p.lng]) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [who, day, loaded]);

  const box = useRef(null);
  return (
    <div className="relative h-full">
    <div ref={box} className="h-full overflow-y-auto pb-[calc(120px+env(safe-area-inset-bottom))]">
      <TopBar className="!pr-2">
        <h1 className="mr-auto text-xl font-bold">이력</h1>
        <IconButton label="이전 날" onClick={() => setDay(addDays(day, -1))}><ChevronLeft size={22} /></IconButton>
        <label className="relative flex min-h-11 items-center font-bold underline decoration-line underline-offset-4">
          {dayLabel(day)}
          <input type="date" aria-label="날짜 고르기" value={inputDay(day)} min={inputDay(oldest)} max={inputDay(Date.now())} onClick={(e) => { try { e.currentTarget.showPicker?.(); } catch { /* 폰이 알아서 연다 */ } }}
            onChange={(e) => e.target.value && setDay(dayStart(new Date(`${e.target.value}T12:00`).getTime()))} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </label>
        <IconButton label="다음 날" disabled={isToday} onClick={() => setDay(addDays(day, 1))}><ChevronRight size={22} /></IconButton>
      </TopBar>
      <div className="px-3 pt-2">
      <div role="group" aria-label="가족 선택" className="no-scrollbar -mx-3 mb-2 flex gap-2 overflow-x-auto px-3 py-1">
        <button type="button" aria-pressed={who === 'all'} onClick={() => setWho('all')} className={`h-11 shrink-0 rounded-full px-5 text-sm font-bold ${who === 'all' ? 'bg-deep text-white' : 'bg-card'}`}>전체</button>
        {members.map((m) => (
          <button key={m.id} type="button" aria-pressed={who === m.id} onClick={() => setWho(m.id)}
            className={`flex h-11 shrink-0 items-center gap-2 rounded-full pr-4 pl-1 text-sm font-bold ${who === m.id ? 'bg-deep text-white' : 'bg-card'}`}>
            <Avatar member={m} size={34} /> {m.nickname}
          </button>
        ))}
      </div>
      {!member && (
        <button type="button" onClick={() => setMonth(true)} className="mb-2 flex w-full items-center gap-3 rounded-sheet bg-accent p-4 text-left text-ink">
          <CalendarHeart size={34} strokeWidth={1.8} className="shrink-0" />
          <span className="min-w-0 flex-1"><span className="block text-[18px] leading-6 font-extrabold">우리 가족의 {new Date(monthToShow(Date.now())).getMonth() + 1}월</span><span className="block text-[14px] leading-5 font-semibold">{monthReady(Date.now()) ? '한 달이 한 장으로 나왔어요' : '함께 간 곳과 몬스터를 한 장으로'}</span></span>
          <ChevronRight size={22} className="shrink-0" />
        </button>
      )}
      {month && <MonthSheet store={store} group={group} members={members} places={places} oldest={oldest} onClose={() => setMonth(false)} />}
      {!member && <TogetherCard store={store} gid={group.id} uid={uid} members={members} />}
      {member && (<>
      <div className="grid grid-cols-2 gap-2">
        <section className="col-span-2 rounded-sheet bg-brand p-4 text-white">
          <div className="text-xs font-semibold">{member?.nickname} 이동 거리</div>
          <div className="font-number text-5xl leading-[52px]">{stats.km}<span className="ml-1 font-sans text-[13px] font-semibold">km</span></div>
        </section>
        <Card><Label>움직인 시간</Label><div className="mt-1 font-number text-[28px] leading-8">{stats.min}<span className="ml-1 font-sans text-[13px] font-semibold">분</span></div></Card>
        <Card><Label>최고 속도</Label><div className="mt-1 font-number text-[28px] leading-8">{stats.top}<span className="ml-1 font-sans text-[13px] font-semibold">km/h</span></div></Card>
      </div>
      {track?.length ? (
        <Replay key={`${who}${day}`} member={member} places={places} points={track} items={items} focus={focus} />
      ) : (
        <p className="mt-2 grid h-56 place-items-center rounded-card bg-card px-6 text-center text-muted">{loaded ? '이 날은 저장된 이동 경로가 없습니다' : '불러오는 중'}</p>
      )}
      {items.length > 0 && (
        <Card className="mt-2 !pb-1">
          <h2 className="text-sm font-bold">하루 기록</h2>
          <ul>{[...items].reverse().map((x) => (
            <TimeItem key={x.type + x.from} item={x} demo={store.isDemo} onAddPlace={onAddPlace}
              onShow={() => setFocus({ key: `${x.type}${x.from}${Date.now()}`, ...(x.points ? { bounds: x.points.map((p) => [p.lat, p.lng]) } : { lat: x.lat, lng: x.lng, zoom: 16 }) })} />
          ))}</ul>
        </Card>
      )}
      <DriveCard key={member.id} store={store} gid={group.id} member={member} places={places} today={dayStart(Date.now())} />
      </>)}
      <EventLog key={`${who}${day}`} events={events} who={who} />
      </div>
    </div>
    <ToTop box={box} />
    </div>
  );
}
