import { useEffect, useState } from 'react'

/** none: 오프라인 저장을 지원하지 않는 환경(개발 서버 등)이라 배지를 숨깁니다. */
export type OfflineStatus = 'none' | 'saving' | 'ready' | 'offline'

export function useOfflineStatus(): OfflineStatus {
  const [online, setOnline] = useState(() => navigator.onLine)
  const [saved, setSaved] = useState<'none' | 'saving' | 'ready'>('none')

  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let alive = true
    const finish = (result: 'ready' | 'none') => alive && setSaved(result)
    setSaved('saving')
    // 등록은 vite-plugin-pwa가 넣어 주는 registerSW.js가 합니다. ready는 파일 저장이 끝난 뒤에 옵니다.
    // 등록이 실패하면 ready가 영영 오지 않으므로, 30초가 지나면 "저장 중" 표시를 숨깁니다.
    const timer = window.setTimeout(() => finish('none'), 30_000)
    try {
      navigator.serviceWorker.ready.then(
        () => {
          window.clearTimeout(timer)
          finish('ready')
        },
        () => finish('none'),
      )
    } catch {
      finish('none')
    }
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [])

  return online ? saved : 'offline'
}
