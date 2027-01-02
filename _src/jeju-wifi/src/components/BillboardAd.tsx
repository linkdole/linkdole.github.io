import { ArrowRight } from 'lucide-react'
import { SISTER_APPS } from '../config/links'
import { useI18n } from '../i18n/I18nContext'
import { Mascot } from './Mascot'

/**
 * 건물 모서리를 감싼 전광판 모양의 자매 앱 광고.
 * 모서리에서 좌우 면이 꺾이고, 캐릭터는 테두리 밖(위·오른쪽)으로 튀어나옵니다.
 * 바깥 상자에 overflow-hidden을 넣으면 캐릭터가 잘리니 주의하세요.
 */
export function BillboardAd() {
  const { t } = useI18n()
  if (!SISTER_APPS.toilet) return null
  return (
    <a
      href={SISTER_APPS.toilet}
      target="_blank"
      rel="noopener noreferrer"
      className="relative mt-10 mb-5 block h-34 transition-transform active:scale-[0.98]"
    >
      <CornerScreen />
      <span className="relative flex h-full flex-col items-start justify-center pr-30 pl-6">
        <span className="text-sm leading-tight">{t.ad.label}</span>
        <span className="mt-0.5 text-xl leading-tight font-bold whitespace-nowrap">{t.ad.title}</span>
        <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-basalt px-3 py-1 text-[15px] leading-tight font-bold text-cream">
          {t.ad.action}
          <ArrowRight className="size-4" strokeWidth={2.75} aria-hidden="true" />
        </span>
      </span>

      <span className="pointer-events-none absolute -top-6 -right-4 h-35 w-32" aria-hidden="true">
        {/* 화면에 비친 그림자: 캐릭터와 어긋나 있어 둘 사이가 떨어져 보입니다. 건물 위 허공에는 비치지 않게 위쪽을 자릅니다. */}
        <span className="absolute right-0 -left-6 top-10 bottom-[-14px] overflow-hidden">
          <Mascot className="absolute top-[-27px] left-[11px] h-35 w-32 opacity-35 blur-[5px] brightness-0" />
        </span>
        {/* 바닥 그림자: 캐릭터가 떠오르면 작고 옅어집니다. */}
        <span className="ad-shadow absolute inset-x-4 -bottom-3.5 h-4 rounded-[50%] bg-[#3a1603]/60 blur-[5px]" />
        <Mascot className="ad-float absolute inset-0 size-full" />
      </span>
    </a>
  )
}

/** 모서리(x=232)가 보는 사람 쪽으로 나온 건물. 왼쪽 면은 밝고 오른쪽 면은 그늘집니다. */
function CornerScreen() {
  const left = 'M9 26L232 10V126L9 112Z'
  const right = 'M232 10L351 28V110L232 126Z'
  return (
    <svg viewBox="0 0 360 136" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
      <defs>
        <linearGradient id="ad-left">
          <stop offset="0" stopColor="#FFC58C" />
          <stop offset=".3" stopColor="#FFE9D0" />
          <stop offset="1" stopColor="#FFD3A4" />
        </linearGradient>
        <linearGradient id="ad-right">
          <stop offset="0" stopColor="#EC7A24" />
          <stop offset="1" stopColor="#A84608" />
        </linearGradient>
        <linearGradient id="ad-stone-left">
          <stop offset="0" stopColor="#E2D3BB" />
          <stop offset="1" stopColor="#FBF4E8" />
        </linearGradient>
        <linearGradient id="ad-stone-right">
          <stop offset="0" stopColor="#CBB798" />
          <stop offset="1" stopColor="#A9926F" />
        </linearGradient>
        <linearGradient id="ad-fold">
          <stop offset="0" stopColor="#7A2F04" stopOpacity="0" />
          <stop offset="1" stopColor="#7A2F04" stopOpacity=".38" />
        </linearGradient>
        <clipPath id="ad-clip">
          <path d="M9 26L232 10L351 28V110L232 126L9 112Z" />
        </clipPath>
        <filter id="ad-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      {/* 석조 테두리 */}
      <path d="M0 18L232 1V135L0 120Z" fill="url(#ad-stone-left)" />
      <path d="M232 1L360 20V118L232 135Z" fill="url(#ad-stone-right)" />

      {/* 꺾인 화면 두 면 */}
      <path d={left} fill="url(#ad-left)" />
      <path d={right} fill="url(#ad-right)" />

      {/* 안쪽으로 깊이 들어간 그림자 */}
      <g clipPath="url(#ad-clip)">
        <rect x="186" width="46" height="136" fill="url(#ad-fold)" />
        <path
          d="M9 26L232 10L351 28V110L232 126L9 112Z"
          fill="none"
          stroke="#5A2203"
          strokeOpacity=".75"
          strokeWidth="13"
          filter="url(#ad-blur)"
        />
      </g>

      {/* 모서리 선과 흐르는 조명 */}
      <path d="M232 10V126" stroke="#FFF3E2" strokeWidth="1.5" strokeOpacity=".8" vectorEffect="non-scaling-stroke" />
      <g fill="none" strokeWidth="3.5" strokeLinejoin="round">
        {['M9 26L232 10L351 28', 'M9 112L232 126L351 110'].map((d) => (
          <g key={d}>
            <path d={d} stroke="#F97316" vectorEffect="non-scaling-stroke" />
            <path d={d} stroke="#FFF1D6" pathLength="100" strokeDasharray="14 36" className="ad-light" />
          </g>
        ))}
      </g>
    </svg>
  )
}
