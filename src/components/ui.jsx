import { useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { tap } from '../platform/haptics.js';
import { t } from '../i18n.js';

export function ProgressBar({ value, total }) {
  return (
    <div
      className="h-2.5 overflow-hidden rounded-full bg-black/35 ring-1 ring-inset ring-white/8"
      role="progressbar"
      aria-label={t('점검 진행률')}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={total}
    >
      <div
        className="h-full origin-left rounded-full bg-linear-to-r from-mint to-mint-soft transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)]"
        style={{ transform: `translateX(${(value / total - 1) * 100}%)` }}
      />
    </div>
  );
}

/** 선택 배경이 미끄러지는 분할 버튼 */
export function Segmented({ options, value, onChange, label }) {
  const index = options.findIndex((o) => o.value === value);
  return (
    <div role="group" aria-label={label} className="relative flex rounded-2xl border border-white/10 bg-black/35 p-1">
      <div
        className="absolute inset-y-1 left-1 rounded-xl bg-white/14 shadow-md transition-transform duration-300 ease-spring"
        style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => {
            tap();
            onChange(o.value);
          }}
          className={`relative flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-2 text-[15px] font-semibold transition-colors ${
            o.value === value ? 'text-white' : 'text-slate-400'
          }`}
        >
          {o.dot && <span className="size-2.5 rounded-full" style={{ background: o.dot }} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ScreenTitle({ title, sub, right }) {
  return (
    <header className="flex items-end justify-between gap-3 pt-3">
      <div>
        <h1 className="text-[26px] leading-tight font-bold tracking-tight text-white">{title}</h1>
        {sub && <p className="mt-1 text-[15px] text-slate-300">{sub}</p>}
      </div>
      {right}
    </header>
  );
}

/** 탭 하나의 스크롤 영역. 위쪽 노치를 피하고, 끝까지 내리면 마지막 내용이 탭 바에서 넉넉히 떨어진다. */
export function ScrollScreen({ children, className = 'pb-32' }) {
  const box = useRef(null);
  const [far, setFar] = useState(false);
  return (
    <div className="relative h-full">
      <div
        ref={box}
        onScroll={(e) => setFar(e.currentTarget.scrollTop > 60)}
        className={`no-bar h-full animate-screen overflow-y-auto overscroll-contain px-4 pt-(--sat) ${className}`}
      >
        {children}
      </div>
      {/* 아래에 내용이 더 있을 때 글자가 뚝 잘려 보이지 않게 옅어지며 끝난다. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-7 bg-linear-to-t from-ink to-transparent" />
      {far && (
        <button
          type="button"
          aria-label={t('맨 위로')}
          onClick={() => {
            tap();
            box.current.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="press absolute bottom-3 left-1/2 z-10 -ml-6 grid size-12 animate-pop place-items-center rounded-full border border-white/20 bg-[#22304f] text-white shadow-card"
        >
          <ArrowUp size={22} strokeWidth={2.6} />
        </button>
      )}
    </div>
  );
}
