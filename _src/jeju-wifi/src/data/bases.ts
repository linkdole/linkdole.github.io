import type { LatLng } from '../utils/distance'

export type BaseId = 'airport' | 'seogwipo' | 'jungmun'

/** GPS를 쓸 수 없을 때 거리를 재는 임시 기준 위치 */
export const BASES: Record<BaseId, LatLng> = {
  airport: { lat: 33.507, lng: 126.4929 },
  seogwipo: { lat: 33.253955, lng: 126.559588 },
  jungmun: { lat: 33.2519, lng: 126.4139 },
}
export const BASE_IDS = Object.keys(BASES) as BaseId[]
