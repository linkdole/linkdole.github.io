import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_LANG, translations, type Lang, type Translation } from './translations'

const STORAGE_KEY = 'jeju-wifi:lang'

interface I18nValue {
  lang: Lang
  setLang: (lang: Lang) => void
  t: Translation
}

const I18nContext = createContext<I18nValue | null>(null)

function readSavedLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved && Object.hasOwn(translations, saved)) return saved as Lang
  } catch {
    // 저장소를 쓸 수 없는 환경이면 기본 언어로 시작합니다.
  }
  return DEFAULT_LANG
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(readSavedLang)

  useEffect(() => {
    // lang 값에 따라 기기가 일본·중국 한자 모양을 맞는 글꼴로 골라 줍니다.
    document.documentElement.lang = lang
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // 저장하지 못해도 사용에는 문제가 없습니다.
    }
  }, [lang])

  const value = useMemo(() => ({ lang, setLang, t: translations[lang] }), [lang])
  return <I18nContext value={value}>{children}</I18nContext>
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n must be used inside I18nProvider')
  return value
}
