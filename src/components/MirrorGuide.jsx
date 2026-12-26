import { useState } from 'react';
import ExpertTip from './ExpertTip.jsx';
import { Segmented } from './ui.jsx';
import { t } from '../i18n.js';

const CASES = {
  gap: { gap: 15, color: '#6ee7b7', title: t('틈이 보이면 대체로 일반 거울'), desc: t('유리 뒷면에 반사막이 있어 유리 두께만큼 손톱과 반사된 손톱이 떨어져 보입니다.') },
  touch: { gap: 0, color: '#fbbf24', title: t('딱 붙어 있으면 양면거울 의심'), desc: t('반사막이 앞면에 있어 손톱과 반사된 손톱의 끝이 맞닿아 보입니다.') },
};

export default function MirrorGuide() {
  const [kind, setKind] = useState('gap');
  const c = CASES[kind];
  return (
    <div className="space-y-4 pt-3">
      <ExpertTip>{t('침대나 샤워기 정면에 붙은 큰 거울부터 해 보세요.')}</ExpertTip>
      <section className="glass overflow-hidden rounded-2xl">
        <Scene gap={c.gap} color={c.color} />
        <div className="p-4">
          <Segmented
            label={t('거울 비교')}
            value={kind}
            onChange={setKind}
            options={[
              { value: 'gap', label: t('틈이 있음'), dot: CASES.gap.color },
              { value: 'touch', label: t('딱 붙음'), dot: CASES.touch.color },
            ]}
          />
          <h2 className="mt-4 text-[20px] font-bold" style={{ color: c.color }}>
            {c.title}
          </h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-slate-200">{c.desc}</p>
        </div>
      </section>

      <section className="glass rounded-2xl p-4">
        <h2 className="text-[17px] font-bold text-white">{t('이렇게 해 보세요')}</h2>
        <ol className="mt-2 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-slate-200 marker:font-bold marker:text-mint-soft">
          <li>{t('손톱 끝을 거울에 수직으로 가볍게 댑니다.')}</li>
          <li>{t('옆에서 비스듬히 보며 손톱 끝과 반사된 끝 사이를 확인합니다.')}</li>
          <li>{t('붙어 보이면 불을 끄고 손전등을 거울에 바짝 대어, 뒤쪽에 빈 공간이 비치는지 봅니다.')}</li>
        </ol>
      </section>

      <p className="px-1 text-[14px] leading-relaxed text-slate-300">
        {t('이 방법만으로 확정할 수는 없습니다. 금속 거울이나 앞면 코팅 거울도 붙어 보일 수 있고, 양면거울인데 틈이 보이는 경우도 있습니다.')}
      </p>
    </div>
  );
}

/** 위는 실제 손가락, 아래는 거울 속 손가락. gap만큼 벌어진다. */
function Scene({ gap, color }) {
  const move = { transition: 'transform .5s cubic-bezier(.34,1.3,.5,1)' };
  return (
    <svg viewBox="0 0 340 236" className="block w-full bg-[#101a30]" role="img" aria-label={gap ? t('손가락과 반사된 손가락 사이에 틈이 있는 그림') : t('손가락과 반사된 손가락이 맞닿은 그림')}>
      <defs>
        <linearGradient id="mg-glass" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#55749f" />
          <stop offset=".5" stopColor="#2c426a" />
          <stop offset="1" stopColor="#1b2b4c" />
        </linearGradient>
        <linearGradient id="mg-skin" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#ffdcc2" />
          <stop offset=".6" stopColor="#f4bd97" />
          <stop offset="1" stopColor="#d9966f" />
        </linearGradient>
        <g id="mg-finger">
          <path d="M-25-124V-28C-25-10-14 0 0 0S25-10 25-28V-124z" fill="url(#mg-skin)" />
          <path d="M-15-38c0-6 30-6 30 0v20C15-6 8 0 0 0S-15-6-15-18z" fill="#ffeee4" stroke="#e0a585" strokeWidth="1.300" />
          <path d="M-10-34c4-2 8-2 11-2v18c-5 1-11-4-11-10z" fill="#fff" opacity=".7" />
          <path d="M-14-68c8 4 20 4 28 0M-12-75c8 3 16 3 24 0" fill="none" stroke="#cf8f6c" strokeWidth="1.800" strokeLinecap="round" />
        </g>
      </defs>
      <rect y="116" width="340" height="120" fill="url(#mg-glass)" />
      <path d="M36 236L112 116h34L70 236zM166 236l76-120h12l-76 120z" fill="#fff" opacity=".07" />
      <g style={{ ...move, transform: `translate(170px, ${116 + gap}px)` }} opacity=".72">
        <use href="#mg-finger" transform="scale(1 -1)" />
      </g>
      <rect y="115" width="340" height="2" fill="#cfe0f5" />
      <use href="#mg-finger" x="170" y="116" />
      <g style={{ opacity: gap ? 1 : 0, transition: 'opacity .3s' }} stroke={color} strokeWidth="2" fill={color}>
        <path d="M204 118h24M204 131h24M222 118v13" fill="none" />
        <text x="236" y="130" stroke="none" fontSize="15" fontWeight="700">{t('틈')}</text>
      </g>
      <g style={{ opacity: gap ? 0 : 1, transition: 'opacity .3s' }} fill="none" stroke={color} strokeWidth="2">
        <circle cx="170" cy="116" r="17" strokeDasharray="4 4" />
        <path d="M188 116h30" />
        <text x="224" y="110" stroke="none" fill={color} fontSize="15" fontWeight="700">{t('틈 없음')}</text>
      </g>
      <g fontSize="14" fontWeight="600" fill="#dbe6f5">
        <text x="18" y="30">{t('내 손가락')}</text>
        <text x="18" y="222">{t('거울 속')}</text>
      </g>
    </svg>
  );
}
