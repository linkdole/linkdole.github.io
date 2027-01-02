import en from './locales/en.json'
import ko from './locales/ko.json'
import ja from './locales/ja.json'
import zhCN from './locales/zh-CN.json'
import zhTW from './locales/zh-TW.json'

export type Translation = typeof en
export type Lang = 'en' | 'ko' | 'ja' | 'zh-CN' | 'zh-TW'

// 언어를 추가할 때: locales/에 JSON을 만들고 아래 두 곳에 한 줄씩 넣으면 됩니다.
export const translations: Record<Lang, Translation> = { en, ko, ja, 'zh-CN': zhCN, 'zh-TW': zhTW }

export const LANGUAGES: { code: Lang; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'ko', label: '한국어' },
  { code: 'ja', label: '日本語' },
  { code: 'zh-CN', label: '简体中文' },
  { code: 'zh-TW', label: '繁體中文' },
]

export const DEFAULT_LANG: Lang = 'en'

/** "Show {n} more" 같은 문구의 빈칸을 채웁니다. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match))
}
