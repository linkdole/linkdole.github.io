import { Camera, DoorOpen, Phone } from 'lucide-react';
import { t } from '../i18n.js';
import { POLICE } from './SuspectGuide.jsx';
import Sheet from './Sheet.jsx';

const STEPS = [
  {
    icon: Camera,
    title: t('손대거나 떼지 말고 사진 찍기'),
    desc: t('지금 상태 그대로, 어디에 있는지 보이게 한 장, 가까이에서 한 장이면 충분합니다.'),
  },
  { icon: DoorOpen, title: t('가방을 챙겨 밖으로 나오기'), desc: t('서두르지 않으셔도 됩니다. 로비처럼 사람이 있는 곳으로 가세요.') },
  { icon: Phone, title: t('경찰에 신고하기'), desc: t('숙소 주소와 방 번호, 찍은 사진이 있다고 알려 주세요. 지금 있는 나라의 번호를 누르세요.') },
];

export default function SuspectSheet({ onClose }) {
  return (
    <Sheet label={t('의심되는 것을 발견했다면?')} onClose={onClose}>
      <h2 className="text-[22px] leading-tight font-bold text-white">{t('의심되는 것을 발견했다면?')}</h2>
      <p className="mt-1.5 text-[15px] text-slate-300">{t('침착하게, 순서대로만 하시면 됩니다.')}</p>
      <ol className="mt-5 space-y-4">
        {STEPS.map(({ icon: Icon, title, desc }, i) => (
          <li key={title} className="flex gap-3.5">
            <span className="relative grid size-12 shrink-0 place-items-center rounded-xl bg-white/8 text-mint-soft">
              <Icon size={24} />
              <span className="absolute -top-1.5 -left-1.5 grid size-6 place-items-center rounded-full bg-mint text-[13px] font-extrabold text-ink">
                {i + 1}
              </span>
            </span>
            <span>
              <span className="block text-[17px] font-bold text-white">{title}</span>
              <span className="mt-0.5 block text-[15px] leading-relaxed text-slate-300">{desc}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex gap-3">
        {POLICE.map(({ number, country }) => (
          <a
            key={number}
            href={`tel:${number}`}
            className="press flex min-h-13 flex-1 items-center justify-center gap-2 rounded-2xl bg-mint text-[17px] font-bold text-ink"
          >
            <Phone size={18} strokeWidth={2.6} /> {country} {number}
          </a>
        ))}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="press mt-3 min-h-13 w-full rounded-2xl border border-white/15 bg-white/6 font-semibold text-white"
      >
        {t('닫기')}
      </button>
    </Sheet>
  );
}
