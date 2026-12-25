import { BatteryCharging, BatteryFull, BatteryLow, BatteryMedium, Bus, Footprints, Pause } from 'lucide-react';
import { STALE_MS } from '../config.js';
import { distanceM } from '../services/geo.js';
import { STATUS } from '../services/motion.js';
import { ago, distanceLabel } from '../services/time.js';
import { Avatar } from './ui.jsx';

const ICONS = { still: Pause, walk: Footprints, vehicle: Bus };

export function StatusBadge({ status }) {
  const Icon = ICONS[status] || Pause;
  const tone = status === 'vehicle' ? 'bg-accent text-ink' : status === 'walk' ? 'bg-tint text-ink' : 'bg-paper text-ink';
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-bold whitespace-nowrap ${tone}`}>
      <Icon size={13} strokeWidth={2.5} /> {STATUS[status]?.label || '정지'}
    </span>
  );
}

function Battery({ loc }) {
  if (loc.battery == null) return null;
  const low = loc.battery <= 20 && !loc.charging;
  const Icon = loc.charging ? BatteryCharging : low ? BatteryLow : loc.battery > 70 ? BatteryFull : BatteryMedium;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${low ? 'text-danger' : 'text-muted'}`}>
      <Icon size={16} /> {loc.battery}%
    </span>
  );
}

/** 등록한 장소 안이면 장소 이름, 아니면 가장 가까운 장소까지의 거리 */
export function whereText(loc, places) {
  if (!places.length) return '';
  const [near] = places.map((p) => ({ p, d: distanceM(p, loc) })).sort((a, b) => a.d - b.d);
  return near.d <= near.p.radius ? near.p.name : `${near.p.name}에서 ${distanceLabel(near.d)}`;
}

export default function MemberCard({ member, loc, places, now, isMe, selected, onSelect }) {
  const stale = loc && now - loc.updatedAt > STALE_MS;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`w-[180px] shrink-0 snap-start rounded-card bg-card p-3 text-left ${selected ? 'ring-3 ring-accent' : ''}`}
    >
      <span className="flex items-center gap-2">
        <Avatar member={member} size={36} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">{member.nickname}{isMe && <span className="ml-1 text-xs font-semibold text-muted">나</span>}</span>
          <span className="block truncate text-xs leading-4 text-muted">{loc ? ago(loc.updatedAt, now) : '위치 없음'}</span>
        </span>
      </span>
      {!member.sharing ? (
        <span className="mt-2 block h-[52px] text-sm text-muted">위치 공유를 꺼 두었습니다</span>
      ) : !loc ? (
        <span className="mt-2 block h-[52px] text-sm text-muted">첫 위치를 기다리는 중</span>
      ) : (
        <>
          <span className="mt-2 flex h-6 items-center justify-between">
            {stale ? <span className="rounded-md bg-line px-1.5 py-0.5 text-xs font-bold">연결 끊김</span> : <StatusBadge status={loc.status} />}
            <Battery loc={loc} />
          </span>
          <span className="mt-1 flex h-6 items-baseline justify-between gap-1">
            <span className="truncate text-[13px] font-semibold">{whereText(loc, places)}</span>
            {!stale && loc.status !== 'still' && (
              <span className="shrink-0 font-number text-xl leading-6">{Math.round(loc.speedKmh)}<span className="ml-0.5 font-sans text-[11px] font-semibold text-muted">km/h</span></span>
            )}
          </span>
        </>
      )}
    </button>
  );
}
