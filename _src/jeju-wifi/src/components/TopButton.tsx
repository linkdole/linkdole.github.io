import { ArrowUp } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'

export function TopButton() {
  const { t } = useI18n()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 320)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!visible) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-10 mx-auto flex max-w-md justify-center">
      {/* 오름처럼 위가 둥근 모양. 오른쪽 길찾기 버튼을 가리지 않게 가운데 둡니다. */}
      <button
        type="button"
        aria-label={t.app.top}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="pointer-events-auto grid h-12 w-14 place-items-center rounded-t-full rounded-b-xl bg-basalt text-cream shadow-lg"
      >
        <ArrowUp className="size-6" strokeWidth={2.5} aria-hidden="true" />
      </button>
    </div>
  )
}
