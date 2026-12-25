import { MessageCircle } from 'lucide-react';
import { isStale } from '../config.js';
import { distanceM } from '../services/geo.js';
import { STATUS } from '../services/motion.js';
import { ago, distanceLabel, stayLabel } from '../services/time.js';
import { Emoji } from './Emoji.jsx';
import { MoodText, activeMood } from './Mood.jsx';
import { Avatar } from './ui.jsx';

export function StatusBadge({ status }) {
  const tone = status === 'vehicle' ? 'bg-accent text-ink' : status === 'walk' ? 'bg-tint text-ink' : 'bg-paper text-ink';
  return <span className={`inline-block rounded-md px-1.5 text-xs leading-5 font-bold whitespace-nowrap ${tone}`}>{STATUS[status]?.label || '정지'}</span>;
}

/** 얼굴 아래에 붙는 배터리 */
export function BatteryPill({ loc, className = '' }) {
  if (loc?.battery == null) return null;
  const low = loc.battery <= 20 && !loc.charging;
  return (
    <span className={`rounded-full px-1.5 text-[11px] leading-[17px] font-bold whitespace-nowrap ${low ? 'bg-danger text-white' : 'bg-ink text-white'} ${className}`}>
      {loc.charging && <Emoji e="⚡" className="-ml-0.5" />}{loc.battery}%
    </span>
  );
}

/** '집 · 2시간 15분째', 장소 밖이면 가장 가까운 장소까지의 거리 */
export function whereText(loc, places, now) {
  const here = loc.place && places.find((p) => p.id === loc.place.id);
  if (here) {
    const until = isStale(loc, now) ? loc.updatedAt : now;
    return `${here.name} · ${stayLabel(until - loc.place.since)}`;
  }
  if (!places.length) return '';
  const [near] = places.map((p) => ({ p, d: distanceM(p, loc) })).sort((a, b) => a.d - b.d);
  return near.d <= near.p.radius ? near.p.name : `${near.p.name}에서 ${distanceLabel(near.d)}`;
}

/** 지도 아래 작은 카드. 누르면 상세 창이 열린다 */
export default function MemberCard({ member, loc, places, now, isMe, wide, onSelect, onQuick }) {
  const stale = loc && isStale(loc, now);
  const mood = activeMood(member, now);
  const line = !member.sharing ? '위치 공유 꺼짐' : !loc ? '첫 위치를 기다리는 중' : whereText(loc, places, now);
  return (
    <div className={`flex items-center gap-1 rounded-sheet py-2 pr-2 pl-2.5 ${wide ? 'bg-paper' : 'w-[252px] shrink-0 bg-card'}`}>
      <button type="button" onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
        <span className="relative shrink-0 pb-1.5">
          <Avatar member={member} size={50} />
          <BatteryPill loc={loc} className="absolute bottom-0 left-1/2 -translate-x-1/2" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-1.5">
            <span className="truncate font-bold">{member.nickname}</span>
            <span className="shrink-0 text-[11px] font-semibold text-muted">{isMe ? '나' : loc ? ago(loc.updatedAt, now) : ''}</span>
          </span>
          <span className="block truncate text-[13px] leading-[19px] font-semibold">{line}</span>
          {loc && member.sharing && (
            <span className="flex items-center gap-1.5">
              {mood && <span className="truncate text-xs leading-5 font-bold text-brand"><MoodText mood={mood} /></span>}
              {stale ? <span className="rounded-md bg-line px-1.5 text-xs leading-5 font-bold">연결 끊김</span> : <StatusBadge status={loc.status} />}
              {!stale && loc.status !== 'still' && <span className="shrink-0 font-number text-[15px] leading-5">{Math.round(loc.speedKmh)}<span className="ml-0.5 font-sans text-[10px] font-semibold text-muted">km/h</span></span>}
            </span>
          )}
        </span>
      </button>
      <button type="button" onClick={onQuick} aria-label={isMe ? '모두에게 빠른 한마디' : `${member.nickname}에게 빠른 한마디`} title="빠른 한마디"
        className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-white"><MessageCircle size={20} fill="currentColor" /></button>
    </div>
  );
}
