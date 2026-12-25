import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EmojiText } from '../components/Emoji.jsx';
import LeafletMap from '../components/LeafletMap.jsx';
import { Avatar, Card, IconButton, Label } from '../components/ui.jsx';
import { useLive } from '../hooks/useLive.js';
import { eventText } from '../services/eventText.js';
import { pathLengthM, splitByGap } from '../services/geo.js';
import { addDays, clock, dayKey, dayLabel, dayStart } from '../services/time.js';

const DOT = { arrive: 'bg-leaf', leave: 'bg-accent', msg: 'bg-brand', sos: 'bg-danger', sosEnd: 'bg-muted' };

export default function HistoryScreen({ store, group, uid, members, places }) {
  const [day, setDay] = useState(() => dayStart(Date.now()));
  const [who, setWho] = useState('all');
  const [focus, setFocus] = useState(null);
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

  const loaded = track !== null;
  useEffect(() => {
    if (track?.length) setFocus({ key: `${who}${day}`, bounds: track.map((p) => [p.lat, p.lng]) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [who, day, loaded]);

  const shown = (events || []).filter((e) => who === 'all' || e.uid === who || e.to === who);
  return (
    <div className="h-full overflow-y-auto px-3 pt-[calc(16px+env(safe-area-inset-top))] pb-[calc(120px+env(safe-area-inset-bottom))]">
      <h1 className="mb-1 px-1 text-xl font-bold">이력</h1>
      <div className="mb-2 flex items-center justify-between">
        <IconButton label="이전 날" onClick={() => setDay(addDays(day, -1))}><ChevronLeft size={22} /></IconButton>
        <span className="font-bold">{dayLabel(day)}</span>
        <IconButton label="다음 날" disabled={isToday} onClick={() => setDay(addDays(day, 1))}><ChevronRight size={22} /></IconButton>
      </div>
      <div role="group" aria-label="가족 선택" className="no-scrollbar -mx-3 mb-2 flex gap-2 overflow-x-auto px-3 py-1">
        <button type="button" aria-pressed={who === 'all'} onClick={() => setWho('all')} className={`h-11 shrink-0 rounded-full px-5 text-sm font-bold ${who === 'all' ? 'bg-deep text-white' : 'bg-card'}`}>전체</button>
        {members.map((m) => (
          <button key={m.id} type="button" aria-pressed={who === m.id} onClick={() => setWho(m.id)}
            className={`flex h-11 shrink-0 items-center gap-2 rounded-full pr-4 pl-1 text-sm font-bold ${who === m.id ? 'bg-deep text-white' : 'bg-card'}`}>
            <Avatar member={m} size={34} /> {m.nickname}
          </button>
        ))}
      </div>
      {member && (<>
      <div className="grid grid-cols-2 gap-2">
        <section className="col-span-2 rounded-sheet bg-brand p-4 text-white">
          <div className="text-xs font-semibold">{member?.nickname} 이동 거리</div>
          <div className="font-number text-5xl leading-[52px]">{stats.km}<span className="ml-1 font-sans text-[13px] font-semibold">km</span></div>
        </section>
        <Card><Label>움직인 시간</Label><div className="mt-1 font-number text-[28px] leading-8">{stats.min}<span className="ml-1 font-sans text-[13px] font-semibold">분</span></div></Card>
        <Card><Label>최고 속도</Label><div className="mt-1 font-number text-[28px] leading-8">{stats.top}<span className="ml-1 font-sans text-[13px] font-semibold">km/h</span></div></Card>
      </div>
      <div className="isolate mt-2 h-56 overflow-hidden rounded-card bg-card">
        {track?.length ? (
          <LeafletMap members={member ? [member] : []} places={places} track={{ points: track, color: member.color }} focus={focus} compact />
        ) : (
          <p className="grid h-full place-items-center px-6 text-center text-muted">{loaded ? '이 날은 저장된 이동 경로가 없습니다' : '불러오는 중'}</p>
        )}
      </div>
      </>)}
      <Card className="mt-2">
        <h2 className="text-sm font-bold">알림 기록</h2>
        {events && !shown.length && <p className="pt-2 text-muted">이 날은 남은 기록이 없습니다.</p>}
        <ul>
          {shown.map((e) => (
            <li key={e.id} className="flex items-center gap-2.5 border-b border-line py-2.5 last:border-0">
              <span className={`size-2 shrink-0 rounded-full ${DOT[e.type]}`} />
              <span className={`min-w-0 flex-1 ${e.type === 'sos' ? 'font-bold text-danger' : ''}`}><EmojiText>{eventText(e)}</EmojiText></span>
              <time className="shrink-0 text-[13px] font-semibold text-muted">{clock(e.at)}</time>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
