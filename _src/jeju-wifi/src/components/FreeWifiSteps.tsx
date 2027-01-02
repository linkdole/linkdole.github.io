import { ArrowDown, Check, Lock, Wifi } from 'lucide-react'
import type { ReactNode } from 'react'
import { useI18n } from '../i18n/I18nContext'

/** ① 와이파이 선택 → ② 이용 정보 등록 → ③ 홍보 화면 확인, 실제 휴대폰 화면 조각처럼 보여 줍니다. */
export function FreeWifiSteps() {
  const { t } = useI18n()
  const pictures = [<WifiListPicture />, <BrowserPicture />, <PromoPicture />]
  return (
    <ol className="mt-4">
      {t.guide.freeSteps.map((step, i) => (
        <li key={i}>
          {i > 0 && <ArrowDown className="mx-auto my-2 size-5 text-tang-deep" strokeWidth={2.5} aria-hidden="true" />}
          <div className="rounded-2xl bg-sand/60 p-4">
            <p className="flex gap-2.5 font-semibold">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-basalt text-[15px] text-cream">
                {i + 1}
              </span>
              <span>{step}</span>
            </p>
            <div className="mt-3" aria-hidden="true">
              {pictures[i]}
            </div>
          </div>
        </li>
      ))}
    </ol>
  )
}

function Screen({ children }: { children: ReactNode }) {
  return <div className="overflow-hidden rounded-xl border border-line bg-white">{children}</div>
}

function WifiListPicture() {
  const rows = [
    { name: 'Jeju Free Wifi', selected: true, locked: false },
    { name: 'Public WiFi Secure', selected: false, locked: true },
  ]
  return (
    <Screen>
      {rows.map(({ name, selected, locked }) => (
        <div
          key={name}
          className={`flex items-center justify-between px-4 py-2.5 text-base ${
            selected ? 'bg-tang-soft font-bold' : 'text-stone'
          }`}
        >
          {name}
          <span className="flex items-center gap-2">
            {locked && <Lock className="size-4" />}
            <Wifi className="size-5" strokeWidth={2.5} />
          </span>
        </div>
      ))}
    </Screen>
  )
}

function AddressBar() {
  return (
    <div className="flex items-center gap-1.5 border-b border-line px-3 py-2">
      <span className="h-6 grow rounded-full bg-sand" />
    </div>
  )
}

function BrowserPicture() {
  return (
    <Screen>
      <AddressBar />
      <div className="mx-auto flex max-w-52 flex-col gap-2.5 py-4">
        <span className="h-8 rounded-lg border border-line bg-cream" />
        <span className="h-8 rounded-lg border border-line bg-cream" />
        <span className="h-9 rounded-lg bg-tang" />
      </div>
    </Screen>
  )
}

function PromoPicture() {
  return (
    <Screen>
      <AddressBar />
      <div className="relative h-24 bg-tang-soft">
        <svg viewBox="0 0 320 96" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <path d="M0 96 120 40 160 34 200 40 320 96Z" className="fill-moss" />
        </svg>
        <span className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-basalt text-cream">
          <Check className="size-5" strokeWidth={3} />
        </span>
      </div>
    </Screen>
  )
}
