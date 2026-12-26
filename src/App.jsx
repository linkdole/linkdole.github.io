import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import TabBar from './components/TabBar.jsx';
import QuickBar from './components/QuickBar.jsx';
import ResultSheet from './components/ResultSheet.jsx';
import HomeScreen from './screens/HomeScreen.jsx';
import LensScreen from './screens/LensScreen.jsx';
import NetworkScreen from './screens/NetworkScreen.jsx';
import ChecklistScreen from './screens/ChecklistScreen.jsx';
import { useProgress } from './hooks/useProgress.js';
import { useAutoUpdate } from './hooks/useAutoUpdate.js';
import { useQuickCheck } from './hooks/useQuickCheck.js';
import { onBack } from './platform/back.js';

// 자기장 화면은 웹에만 있다. 스토어판은 빌드할 때 이 줄이 사라져 코드도 들어가지 않는다.
const MagnetScreen = import.meta.env.MODE === 'store' ? null : lazy(() => import('./screens/MagnetScreen.jsx'));

export default function App() {
  const [tab, setTab] = useState('home');
  const progress = useProgress();
  const quick = useQuickCheck(setTab);
  useAutoUpdate(tab === 'home' && !quick.run && !quick.finished);

  // 안드로이드 뒤로 가기: 열린 창 → 홈 → 앱 내리기 순서
  useEffect(
    () =>
      onBack(() => {
        if (quick.finished) quick.close();
        else if (quick.run) quick.cancel();
        else if (tab !== 'home') setTab('home');
        else return false;
        return true;
      }),
    [tab, quick],
  );

  const showRest = useCallback(() => {
    quick.close();
    setTab('list');
  }, [quick.close]);

  return (
    <div className="relative mx-auto flex h-dvh max-w-[480px] flex-col overflow-hidden bg-ink bg-[radial-gradient(120%_50%_at_50%_0%,#1a2a4c_0%,transparent_70%)] font-sans">
      {/* 탭을 떠나면 화면이 사라지면서 카메라와 센서도 함께 꺼진다. */}
      <main className="relative min-h-0 flex-1">
        {tab === 'home' && <HomeScreen progress={progress} onStart={quick.start} onOpen={setTab} />}
        {tab === 'net' && <NetworkScreen progress={progress} onNext={quick.run?.step === 0 ? quick.next : () => setTab('lens')} />}
        {tab === 'lens' && <LensScreen onSeen={progress.markLens} />}
        {tab === 'list' && <ChecklistScreen checklist={progress} />}
        {MagnetScreen && tab === 'magnet' && (
          <Suspense>
            <MagnetScreen onBack={() => setTab('home')} />
          </Suspense>
        )}
      </main>
      {quick.run && <QuickBar run={quick.run} left={quick.left} onNext={quick.next} onCancel={quick.cancel} />}
      <TabBar tab={tab} onChange={setTab} />
      {quick.finished && <ResultSheet progress={progress} onClose={quick.close} onContinue={showRest} />}
    </div>
  );
}
