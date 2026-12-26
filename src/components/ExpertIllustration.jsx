import { t } from '../i18n.js';
/** 기본 전문가 일러스트. public/expert-mascot.png 를 넣으면 ExpertFrame이 그 사진으로 바꿔 보여 준다. */
export default function ExpertIllustration({ className }) {
  return (
    <svg viewBox="0 0 260 290" preserveAspectRatio="xMidYMax slice" className={className} role="img" aria-label={t('체크리스트와 스캐너를 든 공간 안전 점검 전문가')}>
      <defs>
        <radialGradient id="ex-bg" cx=".5" cy=".36" r=".75">
          <stop stopColor="#5d86b8" />
          <stop offset=".5" stopColor="#2f4d7c" />
          <stop offset="1" stopColor="#18274a" />
        </radialGradient>
        <radialGradient id="ex-skin" cx=".42" cy=".36" r=".75">
          <stop stopColor="#ffe3cd" />
          <stop offset=".62" stopColor="#f8c8a4" />
          <stop offset="1" stopColor="#e2a27c" />
        </radialGradient>
        <linearGradient id="ex-hair" x1=".2" y1="0" x2=".8" y2="1">
          <stop stopColor="#5b4238" />
          <stop offset=".5" stopColor="#33241f" />
          <stop offset="1" stopColor="#1d1412" />
        </linearGradient>
        <linearGradient id="ex-vest" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#34507f" />
          <stop offset=".5" stopColor="#1b2d53" />
          <stop offset="1" stopColor="#0f1b38" />
        </linearGradient>
        <linearGradient id="ex-shirt" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#c5d5e8" />
        </linearGradient>
        <linearGradient id="ex-dev" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#f8fafc" />
          <stop offset="1" stopColor="#a9b9cf" />
        </linearGradient>
        <linearGradient id="ex-beam" x1="0" y1="1" x2=".25" y2="0">
          <stop stopColor="#6ee7b7" stopOpacity=".6" />
          <stop offset="1" stopColor="#6ee7b7" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ex-board" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#f0b25a" />
          <stop offset="1" stopColor="#b9762a" />
        </linearGradient>
      </defs>

      <rect width="260" height="290" fill="url(#ex-bg)" />
      <circle cx="130" cy="112" r="96" fill="#fff" opacity=".06" />
      <circle cx="130" cy="112" r="70" fill="#fff" opacity=".06" />

      {/* 스캐너 빛 */}
      <path d="M207 128 L188 -6 L268 -6 L268 60 Z" fill="url(#ex-beam)" />

      {/* 몸통: 셔츠 → 조끼 */}
      <path d="M30 296c-2-58 20-86 62-96l38-7 38 7c42 10 64 38 62 96z" fill="url(#ex-shirt)" />
      <path d="M62 296V214c9-7 20-11 32-14l14-3 22 40 22-40 14 3c12 3 23 7 32 14v82z" fill="url(#ex-vest)" />
      <path d="M62 250h136v12H62z" fill="#6ee7b7" />
      <path d="M62 250h136v3H62z" fill="#d1fae5" />
      <path d="M130 237v59" stroke="#0a1328" strokeWidth="3" />
      <path d="M130 237v59" stroke="#8fa6c9" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <path d="M94 200l14-3 22 40M166 200l-14-3-22 40" fill="none" stroke="#5975a8" strokeWidth="2" />
      {/* 배지 */}
      <path d="M160 222c5 3 9 5 14 5v10c0 8-6 13-14 16-8-3-14-8-14-16v-10c5 0 9-2 14-5z" fill="#10b981" stroke="#d1fae5" strokeWidth="1.5" />
      <path d="M154 237l4.500 4.500 8-9" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />

      {/* 목과 옷깃 */}
      <path d="M112 160h36v32c0 10-8 20-18 20s-18-10-18-20z" fill="#dc9c77" />
      <path d="M112 172c10 12 26 12 36 0v10c-10 12-26 12-36 0z" fill="#c18261" opacity=".6" />
      <path d="M110 186l-17 13 22 26 15-14zM150 186l17 13-22 26-15-14z" fill="#fff" stroke="#c5d5e8" strokeWidth="1" />

      {/* 얼굴 */}
      <ellipse cx="80" cy="118" rx="10" ry="13" fill="#eeb48e" />
      <ellipse cx="180" cy="118" rx="10" ry="13" fill="#e2a27c" />
      <path d="M82 100c0-34 20-52 48-52s48 18 48 52v18c0 34-22 58-48 58s-48-24-48-58z" fill="url(#ex-skin)" />
      {/* 머리카락 */}
      <path
        d="M78 112c-9-46 12-80 54-80 26 0 40 10 46 24 9 8 10 32 4 56-3-2-5-8-6-16-1-10-5-17-11-22-16 9-44 10-62 2-10 6-15 14-17 24-1 6-4 11-8 12z"
        fill="url(#ex-hair)"
      />
      <path d="M96 60c10-14 30-20 50-15" fill="none" stroke="#a07a66" strokeWidth="5" strokeLinecap="round" opacity=".55" />

      {/* 눈썹·눈 */}
      <path d="M97 101c5-5 13-5 18-2M145 99c5-3 13-3 18 2" fill="none" stroke="#33241f" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="107" cy="118" rx="7" ry="8.500" fill="#2a1c18" />
      <ellipse cx="153" cy="118" rx="7" ry="8.500" fill="#2a1c18" />
      <circle cx="109.500" cy="114.500" r="2.800" fill="#fff" />
      <circle cx="155.500" cy="114.500" r="2.800" fill="#fff" />
      <circle cx="105" cy="121.500" r="1.400" fill="#fff" opacity=".7" />
      <circle cx="151" cy="121.500" r="1.400" fill="#fff" opacity=".7" />
      <ellipse cx="95" cy="134" rx="9" ry="6" fill="#f58f77" opacity=".38" />
      <ellipse cx="165" cy="134" rx="9" ry="6" fill="#f58f77" opacity=".38" />
      <path d="M127 128c1 4 5 5 8 2" fill="none" stroke="#cf8a66" strokeWidth="3" strokeLinecap="round" />
      <path d="M113 144c9 4 25 4 34 0-1 11-8 17-17 17s-16-6-17-17z" fill="#8f2f2d" />
      <path d="M115 145c9 3 21 3 30 0l-1 5c-9 2-19 2-28 0z" fill="#fff" />

      {/* 왼쪽: 체크리스트 */}
      <path d="M30 296c-4-34 0-56 14-74 10 8 18 18 22 32l-4 42z" fill="url(#ex-shirt)" />
      <g transform="rotate(-9 58 232)">
        <rect x="20" y="186" width="74" height="96" rx="9" fill="url(#ex-board)" />
        <rect x="27" y="196" width="60" height="79" rx="4" fill="#fff" />
        <rect x="42" y="180" width="30" height="14" rx="5" fill="#8ea2bf" />
        <rect x="42" y="180" width="30" height="5" rx="2.500" fill="#dbe5f2" />
        {[207, 224, 241].map((y, i) => (
          <g key={y}>
            <rect x="33" y={y} width="11" height="11" rx="3" fill={i < 2 ? '#10b981' : '#e2e8f0'} />
            {i < 2 && <path d={`M35.500 ${y + 5.500}l2.500 2.500 4-4.500`} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
            <rect x="49" y={y + 3.500} width={i === 1 ? 24 : 31} height="4" rx="2" fill="#b6c4d8" />
          </g>
        ))}
      </g>
      <g fill="url(#ex-skin)" stroke="#d99a76" strokeWidth="1">
        <rect x="80" y="240" width="25" height="12" rx="6" />
        <rect x="82" y="252" width="24" height="12" rx="6" />
        <rect x="83" y="264" width="21" height="11" rx="5.500" />
      </g>

      {/* 오른쪽: 스마트 스캐너 */}
      <path d="M198 296c-8-34-2-70 12-92l28 12c4 26 2 54-6 80z" fill="url(#ex-shirt)" />
      <path d="M200 206l38 14-4 13-37-12z" fill="#94a9c6" opacity=".55" />
      <g transform="rotate(8 222 160)">
        <rect x="200" y="122" width="44" height="80" rx="11" fill="url(#ex-dev)" />
        <rect x="205" y="128" width="34" height="42" rx="6" fill="#0b1120" />
        <circle cx="222" cy="149" r="14" fill="none" stroke="#10b981" strokeWidth="1.600" opacity=".55" />
        <circle cx="222" cy="149" r="8" fill="none" stroke="#10b981" strokeWidth="1.600" />
        <circle cx="222" cy="149" r="2.500" fill="#6ee7b7" />
        <circle cx="229" cy="141" r="2.500" fill="#f59e0b" />
        <rect x="211" y="116" width="22" height="9" rx="4" fill="#6ee7b7" />
      </g>
      <g fill="url(#ex-skin)" stroke="#d99a76" strokeWidth="1">
        <rect x="193" y="176" width="29" height="12" rx="6" />
        <rect x="192" y="188" width="29" height="12" rx="6" />
        <rect x="194" y="200" width="26" height="11" rx="5.500" />
        <path d="M239 200c7-6 7-20 3-28-3-5-10-2-9 4l1 22z" />
      </g>
    </svg>
  );
}
