import { Check, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { dayLabel } from '../services/time.js';
import { Button, IconButton } from './ui.jsx';

/** 이동식 단속 자리를 눌렀을 때: 마지막으로 본 날, 또 봤어요, 빼기 */
export default function TrapPanel({ trap, now, onSeen, onDrop, onClose }) {
  const [sure, setSure] = useState(false);
  const days = Math.floor((now - trap.at) / 86_400_000);
  return (
    <section aria-label="카메라 출몰지역" className="sheet-in pointer-events-auto mx-2 rounded-[28px] bg-card px-4 pt-3 pb-4 shadow-xl shadow-deep/25">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 pt-1">
          <h2 className="text-xl leading-6 font-bold">카메라 출몰지역</h2>
          <p className="mt-1 text-[15px] font-semibold text-muted">마지막으로 본 날 {dayLabel(trap.at)}{days > 60 && `, ${Math.floor(days / 30)}달 전`}</p>
        </div>
        <IconButton label="닫기" onClick={onClose} className="!bg-paper"><X size={20} /></IconButton>
      </div>
      <p className="mt-2 text-[15px] leading-[22px]">이동식 단속이 나오던 자리입니다. 이 길을 달리면 500m 앞부터 알려 줍니다. 지금 단속 중이라는 뜻은 아닙니다.</p>
      <div className="mt-3 flex gap-2">
        <Button tone={sure ? 'danger' : 'soft'} onClick={sure ? onDrop : () => setSure(true)}><Trash2 size={17} /> {sure ? '정말 빼기' : '빼기'}</Button>
        <Button className="flex-1" onClick={onSeen}><Check size={18} /> 오늘 또 봤어요</Button>
      </div>
    </section>
  );
}
