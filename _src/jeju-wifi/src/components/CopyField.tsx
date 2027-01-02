import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { fill } from '../i18n/translations'
import { copyText } from '../utils/clipboard'
import { useToast } from './Toast'

export function CopyField({ label, value, copyLabel }: { label: string; value: string; copyLabel: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!done) return
    const timer = window.setTimeout(() => setDone(false), 2000)
    return () => window.clearTimeout(timer)
  }, [done])

  async function copy() {
    const ok = await copyText(value)
    setDone(ok)
    toast(fill(ok ? t.guide.copied : t.guide.copyFailed, { value }))
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-sand/60 py-2.5 pr-2.5 pl-4">
      <div>
        <p className="text-sm text-stone">{label}</p>
        <p className="text-2xl leading-tight font-bold">{value}</p>
      </div>
      <button
        type="button"
        aria-label={copyLabel}
        onClick={copy}
        className="flex h-13 min-w-28 items-center justify-center gap-2 rounded-xl bg-tang px-4 text-base font-bold transition-transform active:scale-[0.97]"
      >
        {done ? <Check className="size-5" strokeWidth={3} aria-hidden="true" /> : <Copy className="size-5" aria-hidden="true" />}
        {t.guide.copy}
      </button>
    </div>
  )
}
