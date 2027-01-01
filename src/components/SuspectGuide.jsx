import { Phone, TriangleAlert } from 'lucide-react';
import { lang, t } from '../i18n.js';

// 언어와 지금 있는 나라가 다를 수 있으므로(일본에 간 한국 여행자) 두 번호를 늘 함께 보여 준다.
const KOREA = { number: '112', country: t('한국') };
const JAPAN = { number: '110', country: t('일본') };
export const POLICE = lang === 'ja' ? [JAPAN, KOREA] : [KOREA, JAPAN];

export default function SuspectGuide({ className = '' }) {
  return (
    <section className={`rounded-2xl border border-warn/30 bg-warn/10 p-4 ${className}`}>
      <h3 className="flex items-center gap-2 text-[16px] font-bold text-amber-200">
        <TriangleAlert size={19} /> {t('의심되는 게 보이면')}
      </h3>
      <p className="mt-2 text-[15px] leading-relaxed text-slate-200">
        {t('만지거나 떼어 내지 말고, 위치가 보이게 사진을 찍은 뒤 그 공간에서 나와 경찰에 신고하세요.')}
      </p>
      <div className="mt-3 flex gap-2.5">
        {POLICE.map(({ number, country }) => (
          <a
            key={number}
            href={`tel:${number}`}
            className="press flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-warn/40 text-[15px] font-bold text-amber-200"
          >
            <Phone size={16} strokeWidth={2.6} /> {country} {number}
          </a>
        ))}
      </div>
    </section>
  );
}
