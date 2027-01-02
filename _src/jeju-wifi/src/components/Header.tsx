import { ChevronDown, Globe } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext'
import { LANGUAGES, type Lang } from '../i18n/translations'
import { Logo } from './Logo'

export function Header() {
  const { lang, setLang, t } = useI18n()
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-cream px-5 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3">
      <div className="flex items-center gap-2.5">
        <Logo className="size-9" />
        <span className="text-xl font-bold tracking-tight whitespace-nowrap">{t.app.name}</span>
      </div>
      <div className="relative">
        <Globe className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2" aria-hidden="true" />
        <select
          aria-label={t.app.language}
          value={lang}
          onChange={(e) => setLang(e.target.value as Lang)}
          className="h-11 appearance-none rounded-full border border-line bg-white pr-9 pl-10 text-base font-semibold"
        >
          {LANGUAGES.map(({ code, label }) => (
            <option key={code} value={code} lang={code}>
              {label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" aria-hidden="true" />
      </div>
    </header>
  )
}
