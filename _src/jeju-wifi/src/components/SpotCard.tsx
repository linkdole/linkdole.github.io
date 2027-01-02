import { Bus, Coffee, Mountain, Plane, Navigation, type LucideIcon } from 'lucide-react'
import { spotName, type Category, type WifiSpot } from '../data/jejuWifi'
import { useI18n } from '../i18n/I18nContext'
import { fill } from '../i18n/translations'
import { directionsUrl, formatDistance } from '../utils/distance'

const ICONS: Record<Category, LucideIcon> = { port: Plane, tour: Mountain, bus: Bus, cafe: Coffee }

interface SpotCardProps {
  spot: WifiSpot
  meters: number
  /** 값이 있으면 가장 가까운 곳으로 크게 강조합니다. */
  highlight?: string
}

export function SpotCard({ spot, meters, highlight }: SpotCardProps) {
  const { t, lang } = useI18n()
  const name = spotName(spot, lang)
  const Icon = ICONS[spot.category]
  const big = Boolean(highlight)

  return (
    <li
      className={`relative overflow-hidden rounded-3xl p-5 ${big ? 'bg-tang' : 'border border-line bg-white'}`}
    >
      {big && <OreumWaves />}
      <div className="relative">
        {highlight && <p className="mb-2 text-base font-semibold">{highlight}</p>}
        <h3 className={`leading-tight font-bold ${big ? 'text-[26px]' : 'text-xl'}`}>{name}</h3>
        {/* 택시 기사나 주민에게 보여 줄 수 있도록 한국어 이름을 함께 둡니다. */}
        {name !== spot.name.ko && (
          <p lang="ko" className={`mt-1 text-[15px] ${big ? '' : 'text-stone'}`}>
            {spot.name.ko}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[15px] leading-tight font-semibold ${
              big ? 'bg-cream/90' : 'bg-sand'
            }`}
          >
            <Icon className="size-4" strokeWidth={2.25} aria-hidden="true" />
            {t.categories[spot.category]}
          </p>
          <p className={`shrink-0 font-bold whitespace-nowrap ${big ? 'text-[26px] leading-none' : 'text-xl text-tang-deep'}`}>
            {formatDistance(meters, t.nearby.here)}
          </p>
        </div>

        <div className={`mt-3 rounded-2xl px-4 py-3 ${big ? 'bg-cream' : 'bg-sand/60'}`}>
          <p className="text-sm text-stone">{t.nearby.network}</p>
          {spot.ssids.length > 0 ? (
            spot.ssids.map((ssid) => (
              <p key={ssid} className="text-lg leading-snug font-bold break-words">
                {ssid}
              </p>
            ))
          ) : (
            <>
              <p className="text-lg leading-snug font-bold">{t.nearby.askCounter}</p>
              <p className="mt-0.5 text-[15px] leading-snug text-stone">{t.nearby.askHint}</p>
            </>
          )}
        </div>

        <a
          href={directionsUrl(spot)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={fill(t.nearby.directionsTo, { place: name })}
          className={`mt-3 flex h-13 items-center justify-center gap-2 rounded-2xl text-lg font-bold transition-transform active:scale-[0.98] ${
            big ? 'bg-basalt text-cream' : 'bg-tang text-basalt'
          }`}
        >
          <Navigation className="size-5" strokeWidth={2.5} aria-hidden="true" />
          {t.nearby.directions}
        </a>
      </div>
    </li>
  )
}

/** 강조 카드 배경: 오름 능선이 와이파이 신호처럼 퍼지는 무늬 */
function OreumWaves() {
  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="xMaxYMin slice"
      className="absolute inset-0 size-full"
      aria-hidden="true"
    >
      <g fill="none" stroke="#FF9443" strokeWidth="20">
        <path d="M90 300C170 110 230 50 300 50s130 60 210 250" />
        <path d="M150 300C210 165 250 110 300 110s90 55 150 190" />
        <path d="M205 300c40-85 62-125 95-125s55 40 95 125" />
      </g>
    </svg>
  )
}
