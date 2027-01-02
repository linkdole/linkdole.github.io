export interface LatLng {
  lat: number
  lng: number
}

const EARTH_RADIUS_M = 6_371_000
const toRad = (deg: number) => (deg * Math.PI) / 180

/** Haversine 공식: 두 좌표 사이의 직선거리(m) */
export function haversine(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** 995m 미만은 10m 단위, 그 이상은 km. 20m 안쪽이면 hereLabel을 보여 줍니다. */
export function formatDistance(meters: number, hereLabel: string): string {
  if (meters < 20) return hereLabel
  if (meters < 995) return `${Math.round(meters / 10) * 10} m`
  const km = meters / 1000
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`
}

/** 제주 본섬과 주변 섬(추자도·마라도 포함)을 감싸는 범위 */
export function isInJeju({ lat, lng }: LatLng): boolean {
  return lat > 33.0 && lat < 34.05 && lng > 126.05 && lng < 127.05
}

/** 한국의 Google 지도는 대중교통 길찾기가 가장 안정적이라 transit을 기본으로 엽니다. */
export function directionsUrl({ lat, lng }: LatLng): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=transit`
}
