import { useCallback, useEffect, useState } from 'react'
import { isInJeju, type LatLng } from '../utils/distance'

export type GeoStatus = 'idle' | 'locating' | 'ok' | 'tooFar' | 'denied' | 'unavailable'

export interface Geo {
  status: GeoStatus
  position: LatLng | null
  locate: () => void
  clear: () => void
}

export function useGeolocation(): Geo {
  const [status, setStatus] = useState<GeoStatus>('idle')
  const [position, setPosition] = useState<LatLng | null>(null)

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setStatus('unavailable')
      return
    }
    setStatus('locating')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const here = { lat: coords.latitude, lng: coords.longitude }
        const inJeju = isInJeju(here)
        setPosition(inJeju ? here : null)
        setStatus(inJeju ? 'ok' : 'tooFar')
      },
      (error) => {
        setPosition(null)
        setStatus(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable')
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 0 },
    )
  }, [])

  const clear = useCallback(() => {
    setPosition(null)
    setStatus('idle')
  }, [])

  // 이미 허용한 사람은 앱을 열자마자 위치를 잡고, 처음 온 사람에게는 버튼을 눌렀을 때만 묻습니다.
  useEffect(() => {
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((permission) => {
        if (permission.state === 'granted') locate()
      })
      .catch(() => {})
  }, [locate])

  return { status, position, locate, clear }
}
