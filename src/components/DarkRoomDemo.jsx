import { t } from '../i18n.js';
/** 카메라가 꺼져 있을 때 보여 주는 예시 장면. 나사 반사와 렌즈 반사의 차이를 알려 준다. */
export default function DarkRoomDemo({ showLabels }) {
  return (
    <svg viewBox="0 0 390 600" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
      <defs>
        <radialGradient id="dr-room" cx=".5" cy=".46" r=".62">
          <stop stopColor="#8b7f70" />
          <stop offset=".45" stopColor="#4a433d" />
          <stop offset="1" stopColor="#0d0c0d" />
        </radialGradient>
        <radialGradient id="dr-glint">
          <stop stopColor="#fff" />
          <stop offset=".22" stopColor="#ffd9cf" />
          <stop offset=".5" stopColor="#ff5a45" stopOpacity=".55" />
          <stop offset="1" stopColor="#ff5a45" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dr-clock" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#2f3136" />
          <stop offset="1" stopColor="#0c0d10" />
        </linearGradient>
        <linearGradient id="dr-wood" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#6d5440" />
          <stop offset="1" stopColor="#1d1611" />
        </linearGradient>
      </defs>
      <rect width="390" height="600" fill="url(#dr-room)" />
      {/* 환풍구 */}
      <g transform="translate(236 176)">
        <rect width="96" height="74" rx="6" fill="#77706a" />
        <rect x="6" y="6" width="84" height="62" rx="3" fill="#2a2725" />
        {[14, 25, 36, 47, 58].map((y) => (
          <rect key={y} x="10" y={y} width="76" height="5" rx="2" fill="#6c655f" />
        ))}
      </g>
      {/* 나사 */}
      <g transform="translate(84 236)">
        <circle r="10" fill="#a8a29a" />
        <circle r="10" fill="none" stroke="#57524d" strokeWidth="1.500" />
        <path d="M-6 0h12M0-6v12" stroke="#4c4743" strokeWidth="2.600" />
        <path d="M-7-4a8 8 0 0 1 8-4" stroke="#fff" strokeWidth="1.600" fill="none" strokeLinecap="round" />
      </g>
      {/* 선반과 탁상시계 */}
      <rect y="392" width="390" height="34" fill="url(#dr-wood)" />
      <ellipse cx="196" cy="394" rx="96" ry="7" fill="#000" opacity=".45" />
      <rect x="112" y="312" width="168" height="80" rx="16" fill="url(#dr-clock)" stroke="#54565c" strokeWidth="1.500" />
      <rect x="122" y="322" width="148" height="60" rx="9" fill="#08090c" />
      <text x="178" y="364" textAnchor="middle" fontSize="32" fontWeight="700" letterSpacing="0" fill="#d7e4ef" opacity=".82" fontFamily="ui-monospace, Menlo, monospace">
        11:42
      </text>
      <circle cx="256" cy="336" r="3.200" fill="#000" stroke="#33363c" />
      <circle cx="256" cy="336" r="13" fill="url(#dr-glint)" className="animate-glint" />
      <circle cx="256" cy="336" r="2" fill="#fff" />
      {showLabels && (
        <g fontSize="14" fontWeight="600" fill="#fff" style={{ paintOrder: 'stroke' }} stroke="#000" strokeOpacity=".6" strokeWidth="3" strokeLinejoin="round">
          <circle cx="256" cy="336" r="22" fill="none" stroke="#fff" strokeOpacity="1" strokeWidth="1.600" strokeDasharray="4 4" />
          <path d="M263 315l12-26" fill="none" stroke="#fff" strokeOpacity="1" strokeWidth="1.500" />
          <text x="278" y="282" textAnchor="middle">{t('구멍 속 또렷한 점')}</text>
          <text x="84" y="272" textAnchor="middle">{t('나사는 넓게 번짐')}</text>
        </g>
      )}
    </svg>
  );
}
