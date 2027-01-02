import { CloudSun, ShieldCheck, Smartphone, Toilet } from 'lucide-react'
import { LinkCard } from '../components/LinkCard'
import { PARTNER_LINKS, SISTER_APPS } from '../config/links'
import { useI18n } from '../i18n/I18nContext'

const SECTION_TITLE = 'mt-7 mb-3 text-xl font-bold'

export function MorePage() {
  const { t } = useI18n()
  const m = t.more
  const installed = window.matchMedia('(display-mode: standalone)').matches
  return (
    <>
      <h1 className="mt-2 text-[32px] leading-[1.1] font-bold tracking-tight">{m.title}</h1>

      <h2 className={SECTION_TITLE}>{m.dataTitle}</h2>
      <div className="space-y-3">
        <LinkCard icon={Smartphone} title={m.esimTitle} body={m.esimBody} href={PARTNER_LINKS.esim} note={m.partnerNote} />
        <LinkCard icon={ShieldCheck} title={m.vpnTitle} body={m.vpnBody} href={PARTNER_LINKS.vpn} note={m.partnerNote} />
      </div>

      <h2 className={SECTION_TITLE}>{m.appsTitle}</h2>
      <div className="space-y-3">
        <LinkCard icon={Toilet} title={m.toiletTitle} body={m.toiletBody} href={SISTER_APPS.toilet} />
        <LinkCard icon={CloudSun} title={m.weatherTitle} body={m.weatherBody} href={SISTER_APPS.weather} />
      </div>

      {!installed && (
        <section className="mt-7 rounded-3xl bg-sand p-5">
          <h2 className="text-xl font-bold">{m.installTitle}</h2>
          <p className="mt-2">{m.installBody}</p>
        </section>
      )}

      <p className="mt-6 text-[15px] text-stone">{m.privacy}</p>
      <p className="mt-1 text-[11px] text-stone/70">v{__APP_VERSION__}</p>
    </>
  )
}
