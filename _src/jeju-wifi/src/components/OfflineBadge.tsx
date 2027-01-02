import { CloudDownload, CloudOff, Check } from 'lucide-react'
import type { OfflineStatus } from '../hooks/useOfflineStatus'
import { useI18n } from '../i18n/I18nContext'

const LOOK = {
  ready: { icon: Check, className: 'bg-moss-soft text-moss' },
  saving: { icon: CloudDownload, className: 'bg-sand text-stone' },
  offline: { icon: CloudOff, className: 'bg-basalt text-cream' },
}

export function OfflineBadge({ status }: { status: OfflineStatus }) {
  const { t } = useI18n()
  if (status === 'none') return null
  const { icon: Icon, className } = LOOK[status]
  return (
    <p className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[15px] font-semibold ${className}`}>
      <Icon className="size-4 shrink-0" strokeWidth={2.75} aria-hidden="true" />
      {t.offline[status]}
    </p>
  )
}
