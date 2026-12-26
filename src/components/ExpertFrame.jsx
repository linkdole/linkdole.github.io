import { useState } from 'react';
import ExpertIllustration from './ExpertIllustration.jsx';
import { t } from '../i18n.js';

// public/expert-mascot.png 를 갈아 끼우면 코드 수정 없이 바뀐다. (26:31 비율, 배경 투명 권장)
// 파일이 없거나 못 불러오면 기본 일러스트를 보여 준다.
const PHOTO = `${import.meta.env.BASE_URL}expert-mascot.png?v=2`;

export default function ExpertFrame({ className = '' }) {
  const [state, setState] = useState('loading'); // loading | ready | missing
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/15 bg-[radial-gradient(circle_at_50%_34%,#8fb4dc_0%,#4b72a8_42%,#20365f_100%)] shadow-card ${className}`}
    >
      {state === 'missing' ? (
        <ExpertIllustration className="block size-full" />
      ) : (
        <img
          src={PHOTO}
          alt={t('스캐너와 점검표를 든 공간 안전 점검 전문가')}
          onLoad={() => setState('ready')}
          onError={() => setState('missing')}
          className={`absolute inset-0 size-full object-cover object-top transition-opacity duration-300 ${state === 'ready' ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/10" />
    </div>
  );
}
