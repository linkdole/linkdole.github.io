import { Bus, Plane, ShieldAlert } from 'lucide-react'
import { Accordion } from '../components/Accordion'
import { CopyField } from '../components/CopyField'
import { FreeWifiSteps } from '../components/FreeWifiSteps'
import { useI18n } from '../i18n/I18nContext'

const CARD = 'mt-4 rounded-3xl border border-line bg-white p-5'
const TAG = 'mb-2 inline-block rounded-full px-3 py-1 text-[15px] font-semibold'
const SECTION_TITLE = 'mt-9 text-2xl font-bold'

export function GuidePage() {
  const { t } = useI18n()
  const g = t.guide
  const tips = [
    { icon: Plane, title: g.airportTitle, body: g.airportBody },
    { icon: Bus, title: g.busTitle, body: g.busBody },
  ]
  return (
    <>
      <h1 className="mt-2 text-[32px] leading-[1.1] font-bold tracking-tight">{g.title}</h1>
      <p className="mt-2 text-lg leading-snug text-stone">{g.intro}</p>

      <section className={CARD}>
        <p className={`${TAG} bg-tang-soft`}>{g.freeTag}</p>
        <h2 className="text-2xl leading-tight font-bold">{g.freeTitle}</h2>
        <FreeWifiSteps />
        <p className="mt-3 text-base text-stone">{g.freeNote}</p>
      </section>

      <section className={CARD}>
        <p className={`${TAG} bg-moss-soft text-moss`}>{g.secureTag}</p>
        <h2 className="text-2xl leading-tight font-bold">{g.secureTitle}</h2>
        <p className="mt-2">{g.secureIntro}</p>
        <div className="mt-4 space-y-2">
          <CopyField label={g.id} value="wifi" copyLabel={g.copyId} />
          <CopyField label={g.password} value="wifi" copyLabel={g.copyPassword} />
        </div>
        <dl className="mt-4 space-y-3 text-base">
          <div>
            <dt className="font-bold">{g.iphone}</dt>
            <dd className="text-stone">{g.iphoneStep}</dd>
          </div>
          <div>
            <dt className="font-bold">{g.android}</dt>
            <dd className="text-stone">{g.androidStep}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-4 rounded-3xl bg-basalt p-5 text-cream">
        <h2 className="flex items-start gap-3 text-xl leading-tight font-bold">
          <ShieldAlert className="size-7 shrink-0 text-tang" strokeWidth={2.25} aria-hidden="true" />
          {g.warningTitle}
        </h2>
        <p className="mt-2.5 text-lg leading-snug">{g.warningBody}</p>
      </section>

      <h2 className={SECTION_TITLE}>{g.tipsTitle}</h2>
      <div className="mt-3 space-y-3">
        {tips.map(({ icon: Icon, title, body }) => (
          <section key={title} className="rounded-3xl bg-sand p-5">
            <h3 className="flex items-center gap-2.5 text-xl font-bold">
              <Icon className="size-6 shrink-0 text-tang-deep" strokeWidth={2.25} aria-hidden="true" />
              {title}
            </h3>
            <p className="mt-2">{body}</p>
          </section>
        ))}
      </div>

      <h2 className={SECTION_TITLE}>{g.faqTitle}</h2>
      <div className="mt-3">
        <Accordion items={g.faq} />
      </div>
    </>
  )
}
