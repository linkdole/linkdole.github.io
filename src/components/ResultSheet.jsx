import { ListChecks } from 'lucide-react';
import Sheet from './Sheet.jsx';
import SuspectGuide from './SuspectGuide.jsx';
import { t } from '../i18n.js';

export default function ResultSheet({ progress, onClose, onContinue }) {
  const { count, total, steps } = progress;

  return (
    <Sheet label={t('빠른 점검 결과')} onClose={onClose}>
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 animate-pop place-items-center rounded-2xl bg-mint text-ink">
          <ListChecks size={30} strokeWidth={2.3} />
        </span>
        <div>
          <h2 className="text-[22px] leading-tight font-bold text-white">{progress.stepsDone === 3 ? t('빠른 점검을 마쳤어요') : t('아직 살펴볼 곳이 남아 있어요')}</h2>
          <p className="mt-1 text-[15px] text-slate-300">
            {t('{total}곳 중 {n}곳을 확인했습니다.', { total, n: count })}
            {!steps.net && ` ${t('Wi-Fi 확인은 아직 남아 있어요.')}`}
            {!steps.lens && ` ${t('렌즈 찾기는 아직 남아 있어요.')}`}
          </p>
        </div>
      </div>
      <p className="mt-4 text-[15px] leading-relaxed text-slate-300">
        {t('눈에 띄는 것이 없었더라도 숨은 카메라가 없다는 뜻은 아닙니다. 걱정되는 물건은 가리거나 방향을 돌려 두되, 화재감지기는 가리지 마세요.')}
      </p>
      <SuspectGuide className="mt-4" />
      <div className="mt-5 flex gap-3">
        {count < total && (
          <button
            type="button"
            onClick={onContinue}
            className="press min-h-13 flex-1 rounded-2xl border border-white/15 bg-white/6 font-semibold text-white"
          >
            {t('남은 {n}곳 보기', { n: total - count })}
          </button>
        )}
        <button type="button" onClick={onClose} className="press min-h-13 flex-1 rounded-2xl bg-mint font-bold text-ink">
          {t('확인')}
        </button>
      </div>
    </Sheet>
  );
}
