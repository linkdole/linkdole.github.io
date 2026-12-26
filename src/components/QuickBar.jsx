import { ChevronRight, X } from 'lucide-react';
import { QUICK_STEPS } from '../hooks/useQuickCheck.js';
import { tap } from '../platform/haptics.js';
import { t } from '../i18n.js';

export default function QuickBar({ run, left, onNext, onCancel }) {
  const last = run.step === QUICK_STEPS.length - 1;
  return (
    <div className="relative z-20 flex animate-sheet items-center gap-2 border-t border-mint/30 bg-[#10233a] py-2 pr-2 pl-4">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold text-white">
          {t('{n}단계', { n: run.step + 1 })} · {QUICK_STEPS[run.step].name}
        </p>
        <div className="mt-1.5 flex items-center gap-1.5">
          {QUICK_STEPS.map((s, i) => (
            <span
              key={s.tab}
              className={`h-1.5 w-6 rounded-full transition-colors duration-500 ${i < run.step ? 'bg-mint' : i === run.step ? 'bg-mint-soft' : 'bg-white/15'}`}
            />
          ))}
          <span className="ml-1 text-[13px] text-slate-300 tabular-nums" role="timer">
            {left > 0 ? t('{t} 남음', { t: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` }) : t('천천히 더 보셔도 됩니다')}
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          tap();
          onNext();
        }}
        className="press flex min-h-11 items-center gap-1 rounded-xl bg-mint pr-2.5 pl-4 text-[15px] font-bold text-ink"
      >
        {last ? t('마치기') : t('다음')}
        <ChevronRight size={18} strokeWidth={2.6} />
      </button>
      <button type="button" aria-label={t('빠른 점검 그만하기')} onClick={onCancel} className="press grid size-11 place-items-center rounded-xl text-slate-300">
        <X size={20} />
      </button>
    </div>
  );
}
