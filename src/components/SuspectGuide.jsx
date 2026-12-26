import { TriangleAlert } from 'lucide-react';
import { lang, t } from '../i18n.js';

export const police = lang === 'ja' ? '110' : '112';

export default function SuspectGuide({ className = '' }) {
  return (
    <section className={`rounded-2xl border border-warn/30 bg-warn/10 p-4 ${className}`}>
      <h3 className="flex items-center gap-2 text-[16px] font-bold text-amber-200">
        <TriangleAlert size={19} /> {t('의심되는 게 보이면')}
      </h3>
      <p className="mt-2 text-[15px] leading-relaxed text-slate-200">
        {t('만지거나 떼어 내지 말고, 위치가 보이게 사진을 찍은 뒤 그 공간에서 나와')}{lang === 'ko' && ' '}
        <a href={`tel:${police}`} className="font-bold text-amber-200 underline underline-offset-4">
          {police}
        </a>
        {t('(일본에서는 110)에 신고하세요.')}
      </p>
    </section>
  );
}
