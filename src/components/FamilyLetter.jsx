import { Send, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { togetherMinutes, togetherSpots } from '../services/insights.js';
import { countTalk, weekNo, writeLetter } from '../services/letter.js';
import { addDays, dayStart } from '../services/time.js';
import { weekEvents, weekTrack } from '../services/week.js';
import { Avatar } from './ui.jsx';

const seenKey = (id) => `kkiri.letter.${id}`;
const seen = (id) => { try { return localStorage.getItem(seenKey(id)) === String(weekNo(Date.now())); } catch { return true; } };
const md = (ms) => { const d = new Date(ms); return `${d.getMonth() + 1}.${d.getDate()}`; };
const span = (min) => (min < 60 ? `${min}분` : `${Math.floor(min / 60)}시간${min < 600 && min % 60 ? ` ${min % 60}분` : ''}`);

const Paw = (p) => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}><ellipse cx="5" cy="11" rx="2.2" ry="3" /><ellipse cx="9.6" cy="6.3" rx="2.2" ry="3.1" /><ellipse cx="14.6" cy="6.3" rx="2.2" ry="3.1" /><ellipse cx="19" cy="11" rx="2.2" ry="3" /><path d="M12 11.2c-3.3 0-6 3.2-6 5.9 0 2 1.5 2.9 3.1 2.9 1.2 0 1.9-.5 2.9-.5s1.7.5 2.9.5c1.6 0 3.1-.9 3.1-2.9 0-2.7-2.7-5.9-6-5.9z" /></svg>;

/** 가족 상세 창 위로 삐죽 나온 봉투. 이번 주 것을 아직 안 봤으면 흔들린다 */
export function LetterButton({ member, onOpen }) {
  const [fresh, setFresh] = useState(() => !seen(member.id));
  return (
    <button type="button" aria-label={`${member.nickname}와 나의 가정통신문 열기`} title="가정통신문" className={`letter-peek ${fresh ? 'fresh' : ''}`}
      onClick={() => { try { localStorage.setItem(seenKey(member.id), String(weekNo(Date.now()))); } catch { /* 다음에 또 흔들릴 뿐이다 */ } setFresh(false); onOpen(); }}>
      <em>가정통신문</em><span><i /><b /><Paw /></span>
    </button>
  );
}

const Row = ({ label, style, children }) => <div className="letter-row"><dt>{label}</dt><dd className="ink" style={style}>{children}</dd></div>;

async function gather({ store, gid, me, you, places }) {
  const now = Date.now();
  const [a, b, events] = await Promise.all([weekTrack(store, gid, me.id), weekTrack(store, gid, you.id), weekEvents(store, gid)]);
  const known = a.length && b.length;
  return {
    minutes: known ? togetherMinutes(a, b, now) : null, spots: known ? togetherSpots(a, b, places, now) : [], ...countTalk(events, me.id, you.id),
    days: Math.max(1, Math.floor((dayStart(now) - dayStart(Math.max(me.joinedAt || now, you.joinedAt || now))) / 86400_000) + 1), week: weekNo(now),
  };
}

/** 냥이가 써 준 이번 주 우리 사이 */
export default function FamilyLetter({ store, gid, me, you, places, onSend, onClose }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    gather({ store, gid, me, you, places }).then((d) => live && setData(d)).catch(() => live && setFailed(true));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const note = data && writeLetter({ me: me.nickname, you: you.nickname, ...data });
  const now = Date.now();
  let step = 0;
  const ink = () => ({ '--at': `${1.3 + step++ * 0.55}s` }); // 한 줄씩 차례로 써 내려간다
  return createPortal(
    <div className="fixed inset-0 z-[2100] overflow-y-auto bg-deep/75" onClick={onClose}>
      <div className="flex min-h-full flex-col items-center justify-center px-4 pt-[calc(16px+env(safe-area-inset-top))] pb-[calc(20px+env(safe-area-inset-bottom))]">
        <div role="dialog" aria-modal="true" aria-label="가정통신문" className={`letter ${note ? 'open' : ''}`} onClick={(e) => e.stopPropagation()}>
          <article className="letter-paper">
            <header>
              <p>끼리 냥이반</p>
              <h2>가정통신문</h2>
              <p>{md(addDays(now, -6))} ~ {md(now)}</p>
            </header>
            {note && (
              <>
                <div className="letter-pair"><Avatar member={me} size={46} /><Avatar member={you} size={46} /><span>{me.nickname}, {you.nickname}</span></div>
                <dl>
                  <Row style={ink()} label="함께한 시간">{data.minutes === null ? '기록 없음' : span(data.minutes)}</Row>
                  <Row style={ink()} label="주고받은 말">{data.sent + data.got}번<small>{me.nickname} {data.sent}, {you.nickname} {data.got}</small></Row>
                  <Row style={ink()} label="같이 있던 곳">{data.spots.length ? `${data.spots.length}곳` : '없음'}{data.spots.length > 0 && <small>{data.spots.slice(0, 3).join(', ')}</small>}</Row>
                  <Row style={ink()} label="한 지도에 산 지">{data.days}일</Row>
                </dl>
                <div className="letter-say">
                  <h3>냥이 선생님 말씀</h3>
                  {note.say.map((x) => <p key={x} className="ink" style={ink()}>{x}</p>)}
                  <h3>숙제</h3>
                  <p className="ink" style={ink()}>{note.homework}</p>
                </div>
                <div className="letter-stamp" style={ink()}><Paw /><b>{note.stamp[0]}<br />{note.stamp[1]}</b></div>
              </>
            )}
          </article>
          <div className="letter-front" aria-hidden="true"><i /><Paw /></div>
        </div>
        {failed && <p role="alert" className="mt-4 rounded-card bg-card px-4 py-2 font-semibold">기록을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.</p>}
        <div className="mt-5 flex w-full max-w-[360px] gap-2" onClick={(e) => e.stopPropagation()}>
          {note && <button type="button" onClick={() => onSend(`숙제: ${note.homework}`)} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-accent font-bold text-ink"><Send size={18} />{you.nickname}에게 숙제 보내기</button>}
          <button type="button" aria-label="닫기" onClick={onClose} className={`grid size-12 shrink-0 place-items-center rounded-full bg-card ${note ? '' : 'mx-auto'}`}><X size={22} /></button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
