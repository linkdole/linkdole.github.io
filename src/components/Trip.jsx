import { MapPin, X } from 'lucide-react';
import { useState } from 'react';
import { placeEmoji } from '../config.js';
import { distanceM } from '../services/geo.js';
import { tripProgress } from '../services/insights.js';
import { Emoji } from './Emoji.jsx';
import { Avatar, Button, Sheet } from './ui.jsx';

/** 지금 '가는 중'인 가족들: [{ member, trip, goal, ...진행 }]. 사람에게 가는 중이면 그 사람의 지금 위치가 목적지다 */
export function activeTrips(members, locations, now) {
  return members.flatMap((m) => {
    if (!m.trip || !m.sharing) return [];
    const to = m.trip.to && locations[m.trip.to];
    const goal = to ? { lat: to.lat, lng: to.lng } : { lat: m.trip.lat, lng: m.trip.lng };
    const p = tripProgress(m.trip, locations[m.id], now, goal);
    return p ? [{ member: m, trip: m.trip, goal, ...p }] : [];
  });
}

const near = (km) => (km < 1 ? `${Math.max(10, Math.round(km * 100) * 10)}m` : `${km.toFixed(1)}km`);

export function TripCard({ item, isMe, onEnd, onShow }) {
  const { member, trip, km, min, ratio } = item;
  return (
    <section aria-label={`${member.nickname} 가는 중`} className="sheet-in pointer-events-auto relative rounded-[24px] bg-deep p-3 text-white shadow-xl shadow-deep/30">
      <button type="button" onClick={onShow} className="block w-full pr-10 text-left">
        <span className="block truncate text-[13px] font-semibold text-[#F9DFC4]">{member.nickname} → {trip.name}</span>
        <span className="flex items-baseline gap-2">
          <span className="font-number text-[26px] leading-8">{min ? `약 ${min >= 60 ? `${Math.floor(min / 60)}시간 ${min % 60 ? `${min % 60}분` : ''}` : `${min}분`}` : '잠시 멈춤'}</span>
          <span className="text-[13px] font-semibold text-white/80">{near(km)} 남음</span>
        </span>
        <span className="relative mt-2 mr-1 mb-1 ml-1 block h-2 rounded-full bg-white/20" aria-hidden="true">
          <span className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${ratio * 100}%` }} />
          <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${Math.min(96, Math.max(4, ratio * 100))}%` }}><Avatar member={member} size={28} /></span>
        </span>
      </button>
      {isMe && <button type="button" onClick={onEnd} aria-label="가는 중 끝내기" title="가는 중 끝내기" className="absolute top-1.5 right-1.5 grid size-11 place-items-center rounded-full"><X size={20} /></button>}
    </section>
  );
}

/** 어디로 가는지 고르는 창 */
export function TripSheet({ uid, me, places, members, locations, onStart, onClose }) {
  const [busy, setBusy] = useState(false);
  const go = (goal) => async () => {
    setBusy(true);
    await onStart({ ...goal, startM: Math.round(distanceM(me, goal)) });
  };
  const people = members.filter((m) => m.id !== uid && m.sharing && locations[m.id]);
  const row = 'flex min-h-14 w-full items-center gap-3 rounded-card bg-paper px-3 text-left font-bold disabled:opacity-50';
  return (
    <Sheet title="어디로 가세요?" onClose={onClose}>
      {!me ? <p>내 위치를 아직 찾지 못했습니다. 잠시 뒤 다시 눌러 주세요.</p> : (
        <div className="space-y-1.5">
          {places.map((p) => (
            <button key={p.id} type="button" disabled={busy} onClick={go({ name: p.name, lat: p.lat, lng: p.lng, radius: p.radius })} className={row}>
              <span className="text-2xl"><Emoji e={placeEmoji(p.kind)} /></span><span className="flex-1 truncate">{p.name}</span><span className="text-[13px] text-muted">{near(distanceM(me, p) / 1000)}</span>
            </button>
          ))}
          {people.map((m) => (
            <button key={m.id} type="button" disabled={busy} onClick={go({ name: `${m.nickname} 있는 곳`, to: m.id, lat: locations[m.id].lat, lng: locations[m.id].lng, radius: 80 })} className={row}>
              <Avatar member={m} size={34} /><span className="flex-1 truncate">{m.nickname} 있는 곳</span><span className="text-[13px] text-muted">{near(distanceM(me, locations[m.id]) / 1000)}</span>
            </button>
          ))}
          {!places.length && !people.length && <p className="flex items-center gap-2"><MapPin size={18} /> 먼저 장소를 등록해 주세요.</p>}
          <p className="pt-1 text-[13px] text-muted">가족 지도에 남은 거리와 도착 예정 시간이 나옵니다. 직선거리와 지금 속도로 어림한 시간이라 실제와 다를 수 있습니다.</p>
        </div>
      )}
      <Button tone="soft" className="mt-3 w-full" onClick={onClose}>닫기</Button>
    </Sheet>
  );
}
