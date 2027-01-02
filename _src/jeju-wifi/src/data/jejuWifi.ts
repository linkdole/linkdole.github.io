import type { Lang } from '../i18n/translations'
import raw from './jejuWifi.json'

export type Category = 'port' | 'tour' | 'bus' | 'cafe' | 'public'
export const CATEGORIES: Category[] = ['port', 'tour', 'bus', 'cafe', 'public']

export interface WifiSpot {
  id: string
  category: Category
  /** 한국어 이름은 필수, 나머지 언어는 없어도 됩니다(공공데이터는 한국어만 제공). */
  name: { ko: string } & Partial<Record<Lang, string>>
  /** 와이파이 이름. 자료에 이름이 없으면 비어 있고, 화면에는 "추정"으로 표시합니다. */
  ssids: string[]
  lat: number
  lng: number
}

interface WifiData {
  source: string
  updatedAt: string
  spots: WifiSpot[]
}

// 데이터 교체: npm run data -- 공공데이터.csv → jejuWifi.json 이 새로 만들어집니다.
export const wifiData = raw as WifiData

export function spotName(spot: WifiSpot, lang: Lang): string {
  return spot.name[lang] ?? spot.name.en ?? spot.name.ko
}
