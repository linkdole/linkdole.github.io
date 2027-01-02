import { Bus, Coffee, Mountain, Navigation, Plane, Wifi, type LucideIcon } from 'lucide-react'
import { spotName, type Category, type WifiSpot } from '../data/jejuWifi'
import { useI18n } from '../i18n/I18nContext'
import { fill } from '../i18n/translations'
import { directionsUrl, formatDistance } from '../utils/distance'

const ICONS: Record<Category, LucideIcon> = { port: Plane, tour: Mountain, bus: Bus, cafe: Coffee }

interface SpotProps {
  spot: WifiSpot
  meters: number
}

/** 가장 가까운 한 곳을 크게 보여 주는 카드 */
export function SpotCard({ spot, meters, highlight }: SpotProps & { highlight: string }) {
  const { t, lang } = useI18n()
  const name = spotName(spot, lang)
  const Icon = ICONS[spot.category]

  return (
    <li className="relative overflow-hidden rounded-3xl bg-tang p-5">
      <OreumWaves />
      <div className="relative">
        <p className="mb-2 text-base font-semibold">{highlight}</p>
        <h3 className="text-[26px] leading-tight font-bold">{name}</h3>
        {/* 택시 기사나 주민에게 보여 줄 수 있도록 한국어 이름을 함께 둡니다. */}
        {name !== spot.name.ko && (
          <p lang="ko" className="mt-1 text-[15px]">
            {spot.name.ko}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-cream/90 px-3 py-1 text-[15px] leading-tight font-semibold whitespace-nowrap">
            <Icon className="size-4" strokeWidth={2.25} aria-hidden="true" />
            {t.categories[spot.category]}
          </p>
          <p className="shrink-0 text-[26px] leading-none font-bold whitespace-nowrap">
            {formatDistance(meters, t.nearby.here)}
          </p>
        </div>

        <div className="mt-3 rounded-2xl bg-cream px-4 py-3">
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
          className="mt-3 flex h-13 items-center justify-center gap-2 rounded-2xl bg-basalt text-lg font-bold text-cream transition-transform active:scale-[0.98]"
        >
          <Navigation className="size-5" strokeWidth={2.5} aria-hidden="true" />
          {t.nearby.directions}
        </a>
      </div>
    </li>
  )
}

/** 나머지 장소를 한눈에 훑어보는 작은 카드 */
export function SpotRow({ spot, meters }: SpotProps) {
  const { t, lang } = useI18n()
  const name = spotName(spot, lang)
  const Icon = ICONS[spot.category]

  return (
    <li className="rounded-2xl border border-line bg-white p-3.5">
      <div className="flex gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-tang-soft text-tang-deep">
          <Icon className="size-5.5" strokeWidth={2.25} aria-hidden="true" />
        </span>
        <div className="min-w-0 grow">
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 text-lg leading-tight font-bold [overflow-wrap:anywhere]">{name}</h3>
            <p className="shrink-0 leading-tight font-bold whitespace-nowrap text-tang-deep">
              {formatDistance(meters, t.nearby.here)}
            </p>
          </div>
          <p className="mt-0.5 text-sm leading-snug text-stone">
            {t.categories[spot.category]}
            {name !== spot.name.ko && <span lang="ko"> · {spot.name.ko}</span>}
          </p>
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <Wifi className="mt-0.5 size-4.5 shrink-0" strokeWidth={2.5} aria-label={t.nearby.network} />
          <div className="min-w-0 text-[15px] leading-snug font-semibold break-words">
            {spot.ssids.length > 0 ? spot.ssids.map((ssid) => <p key={ssid}>{ssid}</p>) : <p>{t.nearby.askCounter}</p>}
          </div>
        </div>
        <a
          href={directionsUrl(spot)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={fill(t.nearby.directionsTo, { place: name })}
          className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-tang px-3.5 text-base font-bold whitespace-nowrap transition-transform active:scale-[0.97]"
        >
          <Navigation className="size-4.5" strokeWidth={2.5} aria-hidden="true" />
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
