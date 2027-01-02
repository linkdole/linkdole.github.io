import { useEffect, useState } from 'react'
import { BottomNav, type TabId } from './components/BottomNav'
import { Header } from './components/Header'
import { ToastProvider } from './components/Toast'
import { TopButton } from './components/TopButton'
import { useGeolocation } from './hooks/useGeolocation'
import { useOfflineStatus } from './hooks/useOfflineStatus'
import { GuidePage } from './pages/GuidePage'
import { MorePage } from './pages/MorePage'
import { NearbyPage } from './pages/NearbyPage'

export default function App() {
  const [tab, setTab] = useState<TabId>('nearby')
  // 탭을 옮겨도 찾은 위치가 유지되도록 App에서 관리합니다.
  const geo = useGeolocation()
  const offline = useOfflineStatus()

  // 중괄호 필수: 최신 크롬의 scrollTo는 값을 돌려주는데, 그대로 반환하면 React가 정리 함수로 오해합니다.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab])

  return (
    <ToastProvider>
      <div className="mx-auto min-h-dvh max-w-md bg-cream pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
        <Header />
        <main className="px-5">
          {tab === 'nearby' && <NearbyPage geo={geo} offline={offline} />}
          {tab === 'guide' && <GuidePage />}
          {tab === 'more' && <MorePage />}
        </main>
      </div>
      <TopButton />
      <BottomNav active={tab} onChange={setTab} />
    </ToastProvider>
  )
}
