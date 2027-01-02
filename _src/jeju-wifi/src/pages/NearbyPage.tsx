import { LocateFixed } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { BillboardAd } from '../components/BillboardAd'
import { Chip } from '../components/Chip'
import { OfflineBadge } from '../components/OfflineBadge'
import { SpotCard, SpotRow } from '../components/SpotCard'
import { BASES, BASE_IDS, type BaseId } from '../data/bases'
import { CATEGORIES, wifiData, type Category } from '../data/jejuWifi'
import type { Geo } from '../hooks/useGeolocation'
import type { OfflineStatus } from '../hooks/useOfflineStatus'
import { useI18n } from '../i18n/I18nContext'
import { fill } from '../i18n/translations'
import { haversine } from '../utils/distance'

const PAGE_SIZE = 20

export function NearbyPage({ geo, offline }: { geo: Geo; offline: OfflineStatus }) {
  const { t } = useI18n()
  const [base, setBase] = useState<BaseId>('airport')
  const [category, setCategory] = useState<Category | 'all'>('all')
  const [limit, setLimit] = useState(PAGE_SIZE)

  const origin = geo.position ?? BASES[base]
  const spots = useMemo(
    () =>
      wifiData.spots
        .filter((spot) => category === 'all' || spot.category === category)
        .map((spot) => ({ spot, meters: haversine(origin, spot) }))
        .sort((a, b) => a.meters - b.meters),
    [origin, category],
  )

  const locating = geo.status === 'locating'
  const notice =
    geo.status === 'denied' || geo.status === 'unavailable' || geo.status === 'tooFar' ? t.nearby[geo.status] : null

  function locate() {
    setBase('airport')
    geo.locate()
  }
  function pickBase(id: BaseId) {
    geo.clear()
    setBase(id)
  }
  function pickCategory(next: Category | 'all') {
    setCategory(next)
    setLimit(PAGE_SIZE)
  }

  return (
    <>
      <OfflineBadge status={offline} />
      <h1 className="mt-3 text-[32px] leading-[1.1] font-bold tracking-tight">{t.nearby.title}</h1>

      <button
        type="button"
        onClick={locate}
        disabled={locating}
        className="mt-4 flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-basalt text-lg font-bold text-cream transition-transform active:scale-[0.98] disabled:opacity-80"
      >
        <LocateFixed className={`size-5.5 text-tang ${locating ? 'animate-spin' : ''}`} strokeWidth={2.5} aria-hidden="true" />
        {locating ? t.nearby.locating : geo.position ? t.nearby.refresh : t.nearby.useMyLocation}
      </button>

      {notice && (
        <p role="alert" className="mt-3 rounded-2xl bg-tang-soft px-4 py-3">
          {notice}
        </p>
      )}

      <p id="from-label" className="mt-5 text-base font-semibold text-stone">
        {t.nearby.from}
      </p>
      <ChipRow labelledBy="from-label">
        {geo.position && (
          <Chip selected onClick={locate}>
            {t.nearby.myLocation}
          </Chip>
        )}
        {BASE_IDS.map((id) => (
          <Chip key={id} selected={!geo.position && base === id} onClick={() => pickBase(id)}>
            {t.bases[id]}
          </Chip>
        ))}
      </ChipRow>

      <div className="mt-4 border-t border-line pt-4">
        <ChipRow label={t.nearby.category}>
          {(['all', ...CATEGORIES] as const).map((id) => (
            <Chip key={id} selected={category === id} onClick={() => pickCategory(id)}>
              {t.categories[id]}
            </Chip>
          ))}
        </ChipRow>
      </div>

      {spots.length === 0 ? (
        <p className="mt-6 rounded-3xl bg-sand px-5 py-8 text-center">{t.nearby.empty}</p>
      ) : (
        <>
          <ul className="mt-4">
            <SpotCard
              spot={spots[0].spot}
              meters={spots[0].meters}
              highlight={geo.position ? t.nearby.closest : fill(t.nearby.closestTo, { place: t.bases[base] })}
            />
          </ul>
          {/* 가장 가까운 곳을 먼저 보여 준 다음, 나머지 목록 앞에 광고판을 둡니다. */}
          <BillboardAd />
          {spots.length > 1 && <h2 className="mb-3 text-xl font-bold">{t.nearby.others}</h2>}
          <ul className="space-y-2.5">
            {spots.slice(1, limit).map(({ spot, meters }) => (
              <SpotRow key={spot.id} spot={spot} meters={meters} />
            ))}
          </ul>
        </>
      )}

      {spots.length > limit && (
        <button
          type="button"
          onClick={() => setLimit(limit + PAGE_SIZE)}
          className="mt-4 h-14 w-full rounded-2xl border-2 border-basalt text-lg font-bold active:bg-sand"
        >
          {fill(t.nearby.showMore, { n: Math.min(PAGE_SIZE, spots.length - limit) })}
        </button>
      )}

      <p className="mt-5 text-[15px] text-stone">
        {fill(t.nearby.sourceNote, {
          n: wifiData.spots.length.toLocaleString('en-US'),
          year: wifiData.updatedAt.slice(0, 4),
        })}
      </p>
    </>
  )
}

/** 옆으로 밀어 보는 칩 줄 */
function ChipRow({ label, labelledBy, children }: { label?: string; labelledBy?: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      aria-labelledby={labelledBy}
      className="no-scrollbar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 py-1"
    >
      {children}
    </div>
  )
}
