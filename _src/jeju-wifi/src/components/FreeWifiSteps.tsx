import { ArrowDown, Lock, Wifi } from 'lucide-react'
import type { ReactNode } from 'react'
import { useI18n } from '../i18n/I18nContext'

/** ① 와이파이 선택 → ② 브라우저 열기 → ③ 이용하기 버튼, 실제 휴대폰 화면 조각처럼 보여 줍니다. */
export function FreeWifiSteps() {
  const { t } = useI18n()
  const pictures = [<WifiListPicture />, <BrowserPicture />, <ButtonPicture meaning={t.guide.freeButtonMeaning} />]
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
    { name: 'Public WiFi Free', selected: true, locked: false },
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

function BrowserPicture() {
  return (
    <Screen>
      <div className="flex items-center gap-1.5 border-b border-line px-3 py-2">
        <span className="h-6 grow rounded-full bg-sand" />
      </div>
      <div className="flex flex-col items-center gap-2 py-4">
        <Wifi className="size-8 text-tang" strokeWidth={2.75} />
        <span className="h-2.5 w-32 rounded-full bg-line" />
        <span className="h-2.5 w-20 rounded-full bg-line" />
      </div>
    </Screen>
  )
}

function ButtonPicture({ meaning }: { meaning: string }) {
  return (
    <Screen>
      <div className="flex items-center justify-center gap-3 py-4">
        <span lang="ko" className="rounded-lg bg-tang px-6 py-2.5 text-lg font-bold ring-4 ring-tang-soft">
          이용하기
        </span>
        {meaning && <span className="text-base text-stone">= {meaning}</span>}
      </div>
    </Screen>
  )
}
