import { Camera, Navigation, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { STALE_MS } from '../config.js';
import { useLive } from '../hooks/useLive.js';
import { eventText } from '../services/eventText.js';
import { pathLengthM, splitByGap } from '../services/geo.js';
import { STATUS } from '../services/motion.js';
import { ago, clock, dayStart } from '../services/time.js';
import { whereText } from './MemberCard.jsx';
import { Emoji, EmojiText } from './Emoji.jsx';
import { EditProfile } from './ProfileFields.jsx';
import { QuickButtons } from './QuickSheet.jsx';
import { Avatar, IconButton } from './ui.jsx';

function Stat({ value, unit, label }) {
  return (
    <div className="min-w-0 flex-1 rounded-card bg-paper px-3 py-2">
      <div className="truncate font-number text-2xl leading-7">{value}<span className="ml-0.5 font-sans text-[11px] font-semibold text-muted">{unit}</span></div>
      <div className="truncate text-[11px] leading-4 font-semibold text-muted">{label}</div>
    </div>
  );
}

/** 가족을 누르면 지도 아래에 열리는 상세 창 */
export default function PersonPanel({ store, groupId, member, loc, places, points, now, isMe, onSend, onClose, toast }) {
  const [edit, setEdit] = useState(false);
  const save = async (p) => {
    setEdit(false);
    try {
      await store.updateProfile(member.id, groupId, p);
      toast('내 프로필을 바꿨습니다');
    } catch {
      toast('바꾸지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.');
    }
  };
  const today = dayStart(now);
  const events = useLive((cb) => store.subscribeEvents(groupId, { from: today }, cb), [], [groupId, today]);
  const last = events.filter((e) => e.uid === member.id).slice(0, 2);
  const km = useMemo(() => (splitByGap(points).reduce((n, s) => n + pathLengthM(s), 0) / 1000).toFixed(1), [points]);
  const stale = loc && now - loc.updatedAt > STALE_MS;
  return (
    <section aria-label={`${member.nickname} 상세`} className="sheet-in pointer-events-auto mx-2 rounded-[28px] bg-card px-4 pt-3 pb-4 shadow-xl shadow-deep/25">
      <div className="flex items-center gap-3">
        {isMe ? (
          <button type="button" onClick={() => setEdit(true)} aria-label="내 얼굴 바꾸기" title="내 얼굴 바꾸기" className="relative shrink-0 rounded-full">
            <Avatar member={member} size={60} />
            <span className="absolute -right-1 -bottom-1 grid size-7 place-items-center rounded-full border-2 border-card bg-ink text-white"><Camera size={13} /></span>
          </button>
        ) : <Avatar member={member} size={60} />}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2"><h2 className="truncate text-xl leading-7 font-bold">{member.nickname}</h2><span className="shrink-0 text-xs font-semibold text-muted">{loc ? ago(loc.updatedAt, now) : ''}</span></div>
          <p className="truncate text-[15px] font-semibold">{!member.sharing ? '위치 공유를 꺼 두었습니다' : !loc ? '첫 위치를 기다리는 중' : whereText(loc, places, now)}</p>
        </div>
        {!isMe && loc && (
          <a href={`https://map.kakao.com/link/to/${encodeURIComponent(member.nickname)},${loc.lat},${loc.lng}`} target="_blank" rel="noopener noreferrer" aria-label="카카오맵으로 길찾기" title="길찾기"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-ink"><Navigation size={20} fill="currentColor" /></a>
        )}
        <IconButton label="닫기" onClick={onClose} className="!bg-paper"><X size={20} /></IconButton>
      </div>
      {loc && (
        <div className="mt-3 flex gap-1.5">
          {stale ? <Stat value="끊김" label="연결" /> : loc.status === 'still' ? <Stat value="정지" label="지금" /> : <Stat value={Math.round(loc.speedKmh)} unit="km/h" label={STATUS[loc.status]?.label} />}
          <Stat value={km} unit="km" label="오늘 이동" />
          {loc.battery != null && <Stat value={<>{loc.charging && <span className="text-lg"><Emoji e="⚡" /></span>}{loc.battery}</>} unit="%" label={loc.charging ? '충전 중' : '배터리'} />}
        </div>
      )}
      {last.length > 0 && (
        <ul className="mt-2.5 space-y-0.5 text-[13px]">
          {last.map((e) => <li key={e.id} className="flex gap-2"><time className="w-[60px] shrink-0 font-semibold text-muted">{clock(e.at)}</time><span className="truncate"><EmojiText>{eventText(e).replace(`${member.nickname} · `, '')}</EmojiText></span></li>)}
        </ul>
      )}
      <div className="mt-2"><QuickButtons onSend={onSend} /></div>
      {edit && createPortal(<EditProfile profile={member} onSave={save} onClose={() => setEdit(false)} />, document.body)}
    </section>
  );
}
