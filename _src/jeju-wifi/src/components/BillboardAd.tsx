import { ArrowRight } from 'lucide-react'
import building from '../assets/billboard.webp'
import tangerine from '../assets/tangerine.webp'
import { SISTER_APPS } from '../config/links'
import { useI18n } from '../i18n/I18nContext'

// 건물 그림(849×714) 위의 위아래 조명 줄을 따라가는 선
const LIGHTS = [
  'M0 161L50 151L100 138L150 125L200 111L250 98L300 87L350 78L400 74L449 74L499 78L549 86L599 97L649 110L699 124L749 138L799 151L849 161',
  'M0 648L50 644L100 638L150 631L200 625L250 619L300 613L350 609L400 607L449 607L499 609L549 613L599 619L649 625L699 631L749 638L799 644L849 648',
]

/**
 * 건물 모서리를 감싼 전광판 모양의 자매 앱 광고.
 * 건물·캐릭터는 그림, 글자는 번역 문구라서 언어를 바꾸면 함께 바뀝니다.
 * 크기는 모두 화면 너비 기준(cqw, %)이라 어떤 휴대폰에서도 비율이 같습니다.
 */
export function BillboardAd() {
  const { t } = useI18n()
  if (!SISTER_APPS.toilet) return null
  return (
    <a
      href={SISTER_APPS.toilet}
      target="_blank"
      rel="noopener noreferrer"
      className="@container relative -mx-5 mt-6 mb-7 block transition-transform active:scale-[0.99]"
    >
      <span className="relative block aspect-[849/620]">
        <span className="absolute inset-x-4 -bottom-3 h-6 rounded-[50%] bg-[#6b4a2c]/35 blur-md" aria-hidden="true" />
        <img src={building} alt="" className="absolute inset-0 size-full" />
        <svg viewBox="0 0 849 714" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
          {LIGHTS.map((d) => (
            <path
              key={d}
              d={d}
              pathLength="100"
              fill="none"
              stroke="#FFFDF5"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray="10 40"
              className="ad-light"
            />
          ))}
        </svg>

        <span className="absolute top-[54%] left-[12.5%] flex -translate-y-1/2 -skew-y-6 flex-col items-start">
          <span className="text-[8.2cqw] leading-[1.08] font-bold tracking-tight whitespace-nowrap text-[#4a2f20]">
            {t.ad.title}
            <br />
            <span className="text-[#d9540a]">{t.ad.accent}</span>
          </span>
          <span className="mt-[1.6cqw] text-[max(13px,3.8cqw)] leading-tight whitespace-nowrap text-[#4a2f20]">
            {t.ad.body}
          </span>
          <span className="mt-[2.6cqw] inline-flex items-center gap-1 rounded-full bg-tang px-[3.4cqw] py-[1.5cqw] text-[max(14px,4cqw)] leading-tight font-bold whitespace-nowrap text-basalt shadow-[0_4px_8px_rgb(185_60_8/0.3)]">
            {t.ad.action}
            <ArrowRight className="size-[1.1em]" strokeWidth={2.75} aria-hidden="true" />
          </span>
        </span>

        {/* 캐릭터: 테두리 밖(위·오른쪽)으로 나오고, 뒤쪽 그림자와 떨어져 떠 보입니다. */}
        <span className="pointer-events-none absolute right-[0.5%] bottom-[23%] w-[54%]" aria-hidden="true">
          <img
            src={tangerine}
            alt=""
            className="absolute inset-0 size-full translate-x-[-4%] translate-y-[7%] opacity-30 blur-[6px] brightness-0"
          />
          <span className="ad-shadow absolute bottom-[-7%] left-[24%] h-[8%] w-[46%] rounded-[50%] bg-[#7a3a0c]/50 blur-[5px]" />
          <img src={tangerine} alt="" className="ad-float relative block w-full" />
        </span>

        <span className="absolute right-[5%] bottom-[5.2%] skew-y-3 text-[max(12px,3.1cqw)] leading-none text-[#4a3526]">
          {t.ad.label}
        </span>
      </span>
    </a>
  )
}
