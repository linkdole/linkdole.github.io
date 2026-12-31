import { Check, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { SECTION_SPEEDS, SPEEDS } from '../services/pins.js';
import { dayLabel } from '../services/time.js';
import { Button, IconButton } from './ui.jsx';

/** 이동식 단속 자리를 눌렀을 때: 마지막으로 본 날, 또 봤어요, 빼기 */
/** 가족이 넣은 고정식 카메라: 제한 속도를 적거나 뺀다 */
export function FixedPanel({ trap, onLimit, onDrop, onClose }) {
  const [sure, setSure] = useState(false);
  return (
    <section aria-label="고정식 카메라" className="sheet-in pointer-events-auto mx-2 rounded-[28px] bg-card px-4 pt-3 pb-4 shadow-xl shadow-deep/25">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 pt-1">
          <h2 className="text-xl leading-6 font-bold">고정식 카메라</h2>
          <p className="mt-1 text-[15px] font-semibold text-muted">{trap.limit ? `제한 속도 ${trap.limit}. 달리면 500m 앞부터 알려 줍니다` : '카메라에 적힌 제한 속도를 눌러 주세요'}</p>
        </div>
        <IconButton label="닫기" onClick={onClose} className="!bg-paper"><X size={20} /></IconButton>
      </div>
      <div className="mt-3 grid grid-cols-8 gap-1">
        {SPEEDS.map((n) => (
          <button key={n} type="button" aria-label={`제한 속도 ${n}`} aria-pressed={trap.limit === n} onClick={() => onLimit(n)}
            className={`grid aspect-square place-items-center rounded-full border-[3.5px] border-[#e0191f] text-[14px] font-extrabold tracking-tighter ${trap.limit === n ? 'bg-ink text-white' : 'bg-white text-ink'}`}>{n}</button>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <Button tone={sure ? 'danger' : 'soft'} onClick={sure ? onDrop : () => setSure(true)}><Trash2 size={17} /> {sure ? '정말 빼기' : '빼기'}</Button>
        <Button className="flex-1" onClick={onClose}><Check size={18} /> 됐어요</Button>
      </div>
    </section>
  );
}

/** 가족이 넣은 구간단속: 제한 속도를 고르면 저장된다 */
export function SectionPanel({ sec, limit, isNew, onLimit, onDrop, onClose }) {
  const [sure, setSure] = useState(false);
  return (
    <section aria-label="구간단속" className="sheet-in pointer-events-auto mx-2 rounded-[28px] bg-card px-4 pt-3 pb-4 shadow-xl shadow-deep/25">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 pt-1">
          <h2 className="text-xl leading-6 font-bold">구간단속 {(sec.len / 1000).toFixed(1)}km</h2>
          <p className="mt-1 text-[15px] font-semibold text-muted">{sec.name && `${sec.name}. `}{isNew ? '빨간 길이 맞으면 제한 속도를 눌러 저장하세요' : `제한 속도 ${limit}. 시작점을 지나면 평균 속도를 잽니다`}</p>
        </div>
        <IconButton label="닫기" onClick={onClose} className="!bg-paper"><X size={20} /></IconButton>
      </div>
      <div className="mt-3 grid grid-cols-8 gap-1">
        {SECTION_SPEEDS.map((n) => (
          <button key={n} type="button" aria-label={`제한 속도 ${n}`} aria-pressed={limit === n} onClick={() => onLimit(n)}
            className={`grid aspect-square place-items-center rounded-full border-[3.5px] border-[#e0191f] text-[14px] font-extrabold tracking-tighter ${limit === n ? 'bg-ink text-white' : 'bg-white text-ink'}`}>{n}</button>
        ))}
      </div>
      {!isNew && <div className="mt-3 flex gap-2">
        <Button tone={sure ? 'danger' : 'soft'} onClick={sure ? onDrop : () => setSure(true)}><Trash2 size={17} /> {sure ? '정말 빼기' : '빼기'}</Button>
        <Button className="flex-1" onClick={onClose}><Check size={18} /> 됐어요</Button>
      </div>}
    </section>
  );
}

export default function TrapPanel({ trap, now, onSeen, onDrop, onClose }) {
  const [sure, setSure] = useState(false);
  const days = Math.floor((now - trap.at) / 86_400_000);
  return (
    <section aria-label="카메라 출몰지역" className="sheet-in pointer-events-auto mx-2 rounded-[28px] bg-card px-4 pt-3 pb-4 shadow-xl shadow-deep/25">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 pt-1">
          <h2 className="text-xl leading-6 font-bold">{trap.booth ? '이동식 단속 부스' : '카메라 출몰지역'}</h2>
          <p className="mt-1 text-[15px] font-semibold text-muted">{trap.booth ? `제한 속도 ${trap.limit}. ${trap.from} 공개 자료` : <>마지막으로 본 날 {dayLabel(trap.at)}{days > 60 && `, ${Math.floor(days / 30)}달 전`}</>}</p>
        </div>
        <IconButton label="닫기" onClick={onClose} className="!bg-paper"><X size={20} /></IconButton>
      </div>
      <p className="mt-2 text-[15px] leading-[22px]">{trap.booth ? '경찰이 이동식 단속을 하는 자리입니다.' : '이동식 단속이 나오던 자리입니다.'} 이 길을 달리면 500m 앞부터 알려 줍니다. 지금 단속 중이라는 뜻은 아닙니다.</p>
      {!trap.booth && <div className="mt-3 flex gap-2">
        <Button tone={sure ? 'danger' : 'soft'} onClick={sure ? onDrop : () => setSure(true)}><Trash2 size={17} /> {sure ? '정말 빼기' : '빼기'}</Button>
        <Button className="flex-1" onClick={onSeen}><Check size={18} /> 오늘 또 봤어요</Button>
      </div>}
    </section>
  );
}
