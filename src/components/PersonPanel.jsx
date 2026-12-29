import { Bike, Camera, Flag, Car, Footprints, MessageCircle, Navigation, PersonStanding, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { isStale } from '../config.js';
import { useAddress } from '../hooks/useAddress.js';
import { useLive } from '../hooks/useLive.js';
import { eventText } from '../services/eventText.js';
import { distanceM, pathLengthM, splitByGap } from '../services/geo.js';
import { travelMinutes } from '../services/insights.js';
import { STATUS } from '../services/motion.js';
import { roadToFix, zoneNow } from '../services/roadLimit.js';
import { ago, clock, dayStart, distanceLabel } from '../services/time.js';
import { whereText } from './MemberCard.jsx';
import { Emoji, EmojiText } from './Emoji.jsx';
import { MoodText, activeMood } from './Mood.jsx';
import FamilyLetter, { LetterButton } from './FamilyLetter.jsx';
import { EditProfile } from './ProfileFields.jsx';
import { QuickButtons } from './QuickSheet.jsx';
import TalkScreen from './TalkScreen.jsx';
import { Sign } from './LimitSheet.jsx';
import Report from './Report.jsx';
import { Avatar, IconButton } from './ui.jsx';

function Stat({ value, unit, label }) {
  return (
    <div className="min-w-0 flex-1 rounded-card bg-paper px-2.5 py-2">
      <div className="truncate font-number text-[22px] leading-7">{value}<span className="ml-0.5 font-sans text-[11px] font-semibold text-muted">{unit}</span></div>
      <div className="truncate text-[11px] leading-4 font-semibold text-muted">{label}</div>
    </div>
  );
}

/** 가족을 누르면 지도 아래에 열리는 상세 창 */
export default function PersonPanel({ store, groupId, member, loc, places, points, now, isMe, self, trip, onTrip, onEndTrip, me, onMood, onSend, onLimit, onClose, toast }) {
  const [edit, setEdit] = useState(false);
  const [letter, setLetter] = useState(false);
  const [talk, setTalk] = useState(false);
  const [report, setReport] = useState(false);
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
  const atPlace = loc?.place && places.some((p) => p.id === loc.place.id);
  const address = useAddress(loc, Boolean(loc) && !atPlace && !store.isDemo);
  const mood = activeMood(member, now);
  const away = !isMe && loc && me ? distanceM(me, loc) : 0;
  const eta = away > 150 && away < 200_000 ? travelMinutes(away) : null;
  const stale = loc && isStale(loc, now);
  const road = stale ? null : roadToFix(member.id, loc, now);
  const zone = road?.now ? zoneNow(loc) : null;
  return (
    <section aria-label={`${member.nickname} 상세`} className="sheet-in pointer-events-auto relative isolate mx-2">
      {!isMe && self && <LetterButton member={member} onOpen={() => setLetter(true)} />}
      <div className="rounded-[28px] bg-card px-4 pt-3 pb-4 shadow-xl shadow-deep/25">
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
          {mood && !isMe && <p className="truncate text-[13px] font-bold text-brand"><MoodText mood={mood} /></p>}
          {address && <p className="truncate text-[13px] text-muted">{address} 근처</p>}
        </div>
        {isMe && loc && (
          <a href={`https://map.kakao.com/link/roadview/${loc.lat},${loc.lng}`} target="_blank" rel="noopener noreferrer" aria-label="거리뷰 보기" title="거리뷰 보기"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-tint text-ink"><Footprints size={20} /></a>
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
      {zone && <p className="mt-1.5 rounded-card bg-[#ffd400] px-3 py-2 text-[13px] font-bold text-[#16282b]">{zone.limit ? `${zone.kind === 'c' ? '어린이' : '노인'} 보호구역 근처 · 표지판 ${zone.limit}` : '학교·유치원 앞 · 어린이 보호구역 근처'}</p>}
      {road && (
        <button type="button" onClick={() => onLimit(road)} className="mt-1.5 flex min-h-12 w-full items-center gap-2.5 rounded-card bg-paper px-3 py-1.5 text-left">
          <Sign limit={road.sure ? road.limit : 0} dim={!road.sure} />
          <span className="min-w-0 flex-1 truncate text-[13px] font-bold">{road.now ? '' : '방금 지난 '}{road.road || '이 길'}<span className="ml-1.5 font-semibold text-muted">{road.fixed ? '가족이 고침' : road.sure ? '' : '확실하지 않음'}</span></span>
          <span className="shrink-0 text-[13px] font-bold text-brand">{road.sure ? '고치기' : '알려 주기'}</span>
        </button>
      )}
      {eta && (
        <div aria-label="나와의 거리" className="mt-1.5 flex items-center gap-3 rounded-card bg-tint px-3 py-2 text-[13px] font-bold">
          <span className="mr-auto truncate">나와 <span className="font-number text-[17px]">{distanceLabel(away)}</span></span>
          {[[PersonStanding, eta.walk, '걸어서'], [Bike, eta.bike, '자전거로'], [Car, eta.car, '차로']].filter(([, n]) => n <= 180).map(([Icon, n, how]) => (
            <span key={how} aria-label={`${how} 약 ${n}분`} className="flex shrink-0 items-center gap-1"><Icon size={16} />{n < 60 ? `${n}분` : `${Math.floor(n / 60)}시간${n % 60 ? ` ${n % 60}분` : ''}`}</span>
          ))}
        </div>
      )}
      {last.length > 0 && (
        <ul className="mt-2.5 space-y-0.5 text-[13px]">
          {last.map((e) => <li key={e.id} className="flex gap-2"><time className="w-[68px] shrink-0 whitespace-nowrap font-semibold text-muted">{clock(e.at)}</time><span className="truncate"><EmojiText>{eventText(e).replace(`${member.nickname} · `, '')}</EmojiText></span></li>)}
        </ul>
      )}
      {isMe && (
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <button type="button" onClick={onMood} className={`flex min-h-12 min-w-0 items-center justify-center gap-1.5 rounded-card bg-tint px-2 font-bold ${loc ? '' : 'col-span-2'}`}>
            <span className="truncate">{mood ? <MoodText mood={mood} /> : <><Emoji e="🍽️" /> 지금 뭐 해?</>}</span>
          </button>
          {loc && (
            <button type="button" onClick={trip ? onEndTrip : onTrip} className="flex min-h-12 min-w-0 items-center justify-center gap-1.5 rounded-card bg-accent px-2 font-bold text-ink">
              <Navigation size={17} fill="currentColor" className="shrink-0" /> <span className="truncate">{trip ? '가는 중 끝내기' : '가는 중 알리기'}</span>
            </button>
          )}
        </div>
      )}
      {isMe ? <div className="mt-2"><QuickButtons compact onSend={onSend} /></div> : self && (
        <div className="mt-3 flex gap-1.5">
          <button type="button" onClick={() => setTalk(true)} className="flex min-h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-card bg-brand text-[17px] font-bold text-white"><MessageCircle size={21} />메시지 보내기</button>
          {loc && (
            <a href={`https://map.kakao.com/link/to/${encodeURIComponent(member.nickname)},${loc.lat},${loc.lng}`} target="_blank" rel="noopener noreferrer" aria-label="카카오맵으로 길찾기" title="길찾기"
              className="grid size-14 shrink-0 place-items-center rounded-card bg-accent text-ink"><Navigation size={20} fill="currentColor" /></a>
          )}
          {loc && (
            <a href={`https://map.kakao.com/link/roadview/${loc.lat},${loc.lng}`} target="_blank" rel="noopener noreferrer" aria-label="거리뷰 보기" title="거리뷰 보기"
              className="grid size-14 shrink-0 place-items-center rounded-card bg-tint text-ink"><Footprints size={20} /></a>
          )}
        </div>
      )}
      {!isMe && <button type="button" onClick={() => setReport(true)} className="mx-auto -mb-2 flex min-h-11 items-center gap-1 px-3 text-[13px] font-semibold text-muted"><Flag size={13} /> 신고·차단</button>}
      </div>
      {report && <Report groupId={groupId} uid={member.id} name={member.nickname} toast={toast} onBlocked={onClose} onClose={() => setReport(false)} />}
      {letter && <FamilyLetter store={store} gid={groupId} me={self} you={member} places={places} onSend={(text) => { setLetter(false); onSend(text); }} onClose={() => setLetter(false)} />}
      {talk && <TalkScreen store={store} groupId={groupId} me={self} you={member} where={!member.sharing ? '위치 공유 꺼 둠' : loc ? whereText(loc, places, now) : ''} onSend={onSend} onClose={() => setTalk(false)} />}
      {edit && <EditProfile profile={member} onSave={save} onClose={() => setEdit(false)} />}
    </section>
  );
}
