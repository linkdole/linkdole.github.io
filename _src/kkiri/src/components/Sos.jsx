import { Phone } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SOS_HOLD_MS } from '../config.js';
import { clock } from '../services/time.js';

const RING = 2 * Math.PI * 27;

/** 2초간 길게 눌러야 보내진다. 중간에 떼거나 손가락이 벗어나면 취소 */
export function SosButton({ onSend, onTooShort }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef(0);
  const start = () => {
    if (timer.current) return;
    setHolding(true);
    navigator.vibrate?.(30);
    timer.current = setTimeout(() => {
      timer.current = 0;
      setHolding(false);
      navigator.vibrate?.([200, 100, 200]);
      onSend();
    }, SOS_HOLD_MS);
  };
  const cancel = () => {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = 0;
    setHolding(false);
    onTooShort();
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const isKey = (e) => e.key === ' ' || e.key === 'Enter';
  return (
    <button
      type="button"
      aria-label="SOS, 2초간 길게 누르면 그룹 전체에 긴급 알림을 보냅니다"
      onPointerDown={(e) => { if (e.button === 0) { e.currentTarget.setPointerCapture?.(e.pointerId); start(); } }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        if (e.clientX < r.left - 20 || e.clientX > r.right + 20 || e.clientY < r.top - 20 || e.clientY > r.bottom + 20) cancel();
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => { if (isKey(e)) { e.preventDefault(); if (!e.repeat) start(); } }}
      onKeyUp={(e) => isKey(e) && cancel()}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()}
      className="pointer-events-auto relative grid size-[60px] touch-none place-items-center select-none"
      style={{ WebkitTouchCallout: 'none' }}
    >
      <svg viewBox="0 0 60 60" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="30" cy="30" r="27" fill="none" stroke="#fff" strokeWidth="6" />
        <circle cx="30" cy="30" r="27" fill="none" stroke="#D9691F" strokeWidth="6" strokeDasharray={RING} strokeDashoffset={holding ? 0 : RING}
          style={{ transition: holding ? `stroke-dashoffset ${SOS_HOLD_MS}ms linear` : 'none' }} />
      </svg>
      <span className="grid size-12 place-items-center rounded-full bg-danger text-[15px] font-bold text-white">SOS</span>
    </button>
  );
}

/** 내가 보낸 SOS 상태 */
export function MySosPanel({ sos, status, isDemo, onClear }) {
  const line = status === 'sending' ? '보내는 중입니다' : status === 'queued' ? '아직 전송되지 않았습니다. 인터넷이 연결되면 바로 보냅니다.' : `${clock(sos.at)}에 그룹 전체로 보냈습니다`;
  return (
    <div role="alert" className="pointer-events-auto max-w-sm rounded-card bg-danger p-3 text-white">
      <p className="font-bold">SOS {line}</p>
      <p className="mt-0.5 text-[13px] leading-[18px]">
        {sos.lat == null ? '현재 위치는 아직 찾지 못했습니다. ' : '현재 위치를 함께 보냈습니다. '}
        {isDemo ? '체험 모드라 실제로 전송되지는 않습니다.' : '앱을 열어 둔 가족에게만 바로 뜨고, 112·119에는 신고되지 않습니다. 급하면 전화하세요.'}
      </p>
      <div className="mt-2 flex gap-2">
        <a href="tel:112" className="flex h-11 flex-1 items-center justify-center gap-1 rounded-full bg-white font-bold text-ink"><Phone size={15} /> 112</a>
        <a href="tel:119" className="flex h-11 flex-1 items-center justify-center gap-1 rounded-full bg-white font-bold text-ink"><Phone size={15} /> 119</a>
        <button type="button" onClick={onClear} className="h-11 flex-1 rounded-full border-2 border-white font-bold">해제</button>
      </div>
    </div>
  );
}

/** 다른 가족의 SOS. 어느 탭에 있든 맨 위에 뜬다 */
export function SosAlert({ sos, groupName, onShow, onAck }) {
  return (
    <div role="alert" className="pointer-events-auto rounded-card bg-danger p-4 text-white">
      <p className="text-lg font-bold">{sos.nickname} 긴급 호출</p>
      <p className="text-sm">{groupName}, {clock(sos.at)}{sos.lat == null && ', 위치를 아직 받지 못했습니다'}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={sos.lat == null} onClick={onShow} className="h-12 flex-1 rounded-full bg-white font-bold text-ink">위치 보기</button>
        <button type="button" onClick={onAck} className="h-12 flex-1 rounded-full border-2 border-white font-bold">확인했다고 알리기</button>
      </div>
    </div>
  );
}
