import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n.js';

const OBJECTS = [
  { x: 0.16, power: 0, name: t('나무 화분') },
  { x: 0.5, power: 62, name: t('멀티탭') },
  { x: 0.84, power: 150, name: t('스피커') },
];
const EARTH = 47;

/** 폰 위치에 따른 체험용 자기장. 가까울수록 빠르게 커지는 실제 성질만 흉내 낸다. */
export function fieldAt(x) {
  const near = OBJECTS.reduce((sum, o) => sum + o.power / (1 + ((x - o.x) / 0.085) ** 2) ** 1.5, 0);
  return EARTH + near + (Math.random() - 0.5) * 1.6;
}

/** 폰 그림을 좌우로 끌어 보는 체험 장면. 손대기 전에는 스스로 천천히 움직인다. */
export default function MagnetDemoScene({ posRef }) {
  const box = useRef(null);
  const [x, setX] = useState(posRef.current);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    posRef.current = x;
  }, [x, posRef]);

  useEffect(() => {
    if (!auto) return;
    const began = performance.now();
    const from = posRef.current;
    let id;
    const move = (now) => {
      // 기준값을 잡는 동안은 화분 옆에 머문다.
      const t = Math.max(0, now - began - 1600) / 1000;
      setX(from + ((1 - Math.cos(t * 0.75)) / 2) * (0.86 - from));
      id = requestAnimationFrame(move);
    };
    id = requestAnimationFrame(move);
    return () => cancelAnimationFrame(id);
  }, [auto, posRef]);

  const drag = (e) => {
    const r = box.current.getBoundingClientRect();
    setAuto(false);
    setX(Math.min(0.94, Math.max(0.06, (e.clientX - r.left) / r.width)));
  };

  return (
    <div
      ref={box}
      role="slider"
      tabIndex={0}
      aria-label={t('체험용 휴대폰 위치')}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(x * 100)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag(e);
      }}
      onPointerMove={(e) => e.buttons && drag(e)}
      onKeyDown={(e) => {
        const step = { ArrowLeft: -0.04, ArrowRight: 0.04 }[e.key];
        if (!step) return;
        setAuto(false);
        setX((v) => Math.min(0.94, Math.max(0.06, v + step)));
      }}
      className="relative h-34 cursor-grab touch-pan-y overflow-hidden rounded-2xl border border-white/10 bg-linear-to-b from-[#1b2743] to-[#121b30] select-none active:cursor-grabbing"
    >
      <div className="absolute inset-x-0 bottom-0 h-8 bg-[#3a2c26]" />
      <div className="absolute inset-x-0 bottom-8 h-1 bg-[#6b5143]" />
      {OBJECTS.map((o, i) => (
        <div key={o.name} className="absolute bottom-0 flex w-24 -translate-x-1/2 flex-col items-center" style={{ left: `${o.x * 100}%` }}>
          <Prop kind={i} />
          <span className="flex h-8 items-center pt-1 text-[13px] font-medium text-slate-200">{o.name}</span>
        </div>
      ))}
      <svg viewBox="0 0 40 62" className="absolute top-2 h-15 -translate-x-1/2 drop-shadow-lg" style={{ left: `${x * 100}%` }}>
        <rect x="4" y="1" width="32" height="58" rx="7" fill="#e2e8f0" />
        <rect x="6.500" y="3.500" width="27" height="53" rx="5" fill="#0b1120" />
        <circle cx="20" cy="30" r="8" fill="none" stroke="#10b981" strokeWidth="2" />
        <circle cx="20" cy="30" r="2.500" fill="#6ee7b7" />
      </svg>
    </div>
  );
}

function Prop({ kind }) {
  if (kind === 0)
    return (
      <svg viewBox="0 0 50 50" className="h-12">
        <path d="M25 30C12 28 8 16 10 6c10 2 16 10 15 24zM25 30C38 26 42 14 38 3 28 6 23 16 25 30z" fill="#3f9a6b" />
        <path d="M25 30C22 18 24 8 27 2c6 8 5 18-2 28z" fill="#6cc894" />
        <path d="M13 29h24l-3 21H16z" fill="#c98f5d" />
        <path d="M12 27h26v6H12z" fill="#dea876" />
      </svg>
    );
  if (kind === 1)
    return (
      <svg viewBox="0 0 80 30" className="h-7">
        <rect y="6" width="80" height="24" rx="7" fill="#e8edf5" />
        <rect y="22" width="80" height="8" rx="4" fill="#b9c5d6" />
        {[16, 38, 60].map((x) => (
          <g key={x}>
            <circle cx={x} cy="16" r="7.500" fill="#cbd5e1" />
            <circle cx={x - 2.500} cy="16" r="1.500" fill="#334155" />
            <circle cx={x + 2.500} cy="16" r="1.500" fill="#334155" />
          </g>
        ))}
        <circle cx="74" cy="13" r="2" fill="#ef4444" />
      </svg>
    );
  return (
    <svg viewBox="0 0 40 52" className="h-12">
      <rect width="40" height="52" rx="6" fill="#4b5a78" />
      <rect x="2" y="2" width="36" height="48" rx="5" fill="#26324d" />
      <circle cx="20" cy="14" r="6" fill="#0d1426" stroke="#6b7da0" strokeWidth="1.500" />
      <circle cx="20" cy="34" r="12" fill="#0d1426" stroke="#6b7da0" strokeWidth="1.500" />
      <circle cx="20" cy="34" r="5" fill="#4b5a78" />
    </svg>
  );
}
