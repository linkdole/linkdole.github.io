import { LayoutGrid, MapPin, Wifi, type LucideIcon } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext'

export type TabId = 'nearby' | 'guide' | 'more'

const TABS: { id: TabId; icon: LucideIcon }[] = [
  { id: 'nearby', icon: MapPin },
  { id: 'guide', icon: Wifi },
  { id: 'more', icon: LayoutGrid },
]

export function BottomNav({ active, onChange }: { active: TabId; onChange: (tab: TabId) => void }) {
  const { t } = useI18n()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20">
      <div className="mx-auto grid max-w-md grid-cols-3 gap-1 border-t border-line bg-white px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
        {TABS.map(({ id, icon: Icon }) => {
          const selected = id === active
          return (
            <button
              key={id}
              type="button"
              aria-current={selected ? 'page' : undefined}
              onClick={() => onChange(id)}
              className={`flex min-h-15 flex-col items-center justify-center gap-0.5 rounded-2xl text-[15px] font-semibold transition-colors ${
                selected ? 'bg-tang-soft text-basalt' : 'text-stone active:bg-sand'
              }`}
            >
              <Icon className={`size-6 ${selected ? 'text-tang-deep' : ''}`} strokeWidth={2.25} aria-hidden="true" />
              {t.tabs[id]}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
