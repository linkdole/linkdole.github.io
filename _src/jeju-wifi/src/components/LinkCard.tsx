import { ArrowUpRight, type LucideIcon } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext'

interface LinkCardProps {
  icon: LucideIcon
  title: string
  body: string
  /** null이면 "준비 중"으로 표시합니다. */
  href: string | null
  note?: string
}

export function LinkCard({ icon: Icon, title, body, href, note }: LinkCardProps) {
  const { t } = useI18n()
  const content = (
    <>
      <span className={`grid size-13 shrink-0 place-items-center rounded-2xl ${href ? 'bg-tang' : 'bg-sand'}`}>
        <Icon className="size-6" strokeWidth={2.25} aria-hidden="true" />
      </span>
      <span className="min-w-0 grow">
        <span className="block text-lg leading-tight font-bold">{title}</span>
        <span className="mt-1 block text-base leading-snug text-stone">{body}</span>
        {href ? (
          note && <span className="mt-1 block text-sm text-stone">{note}</span>
        ) : (
          <span className="mt-2 inline-block rounded-full bg-sand px-3 py-0.5 text-sm font-semibold text-stone">
            {t.more.comingSoon}
          </span>
        )}
      </span>
      {href && <ArrowUpRight className="size-6 shrink-0 text-tang-deep" strokeWidth={2.5} aria-hidden="true" />}
    </>
  )
  const className = 'flex items-center gap-4 rounded-3xl border border-line bg-white p-4'
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${className} active:bg-sand`}>
      {content}
    </a>
  ) : (
    <div className={className}>{content}</div>
  )
}
