import { useCallback, useEffect, useState } from 'react';
import { isAndroid, isNative, tracker } from '../native/bridge.js';
import { Emoji } from './Emoji.jsx';
import { Button, Sheet } from './ui.jsx';

/** 앱을 닫아도 위치가 보이려면 폰에서 허용해야 하는 것들. 다 되면 step 은 'done' */
export function useAlwaysOn(active) {
  const [status, setStatus] = useState(null);
  const refresh = useCallback(() => tracker?.status().then(setStatus).catch(() => {}), []);
  useEffect(() => {
    if (!isNative || !active) return undefined;
    refresh();
    const sub = tracker.addListener('status', setStatus);
    return () => { sub.then((h) => h.remove()); };
  }, [active, refresh]);
  const step = !status ? null : status.permission !== 'always' ? status.permission : !status.precise ? 'coarse' : isAndroid && !status.battery ? 'battery' : 'done';
  return { step, refresh };
}

const TEXT = {
  ask: ['내 위치를 가족에게', '지도에 내 위치를 보여 주려면 위치 권한이 필요합니다. 우리 그룹 사람만 볼 수 있고, 설정에서 언제든 끌 수 있습니다.'],
  whenInUse: ['앱을 닫아도 보이게', `지금은 이 앱을 보고 있을 때만 위치가 전해집니다. 앱을 닫아도 가족이 볼 수 있게 하려면 위치를 ‘항상${isAndroid ? ' 허용' : ''}’으로 바꿔 주세요.`],
  denied: ['위치 권한이 꺼져 있습니다', '폰 설정에서 이 앱의 위치를 켜 주세요.'],
  coarse: ['정확한 위치가 꺼져 있습니다', '대강의 위치만 받고 있어 집 도착과 출발을 알 수 없습니다. 폰 설정에서 ‘정확한 위치’를 켜 주세요.'],
  battery: ['폰이 앱을 재우지 않게', '배터리를 아끼려고 폰이 이 앱을 멈추면 위치도 멈춥니다. 다음 창에서 ‘허용’을 눌러 주세요.'],
};
const PATH = isAndroid ? ['권한', '위치', '항상 허용'] : ['위치', '항상', '정확한 위치 켜기'];

export default function AlwaysGuide({ step, refresh, onClose }) {
  const [asked, setAsked] = useState(null); // 한 번 물었는데도 그대로면 폰 설정으로 보낸다
  useEffect(() => { if (step === 'done') onClose(); }, [step, onClose]);
  if (!TEXT[step]) return null;
  const [title, text] = TEXT[step];
  const settings = step === 'denied' || step === 'coarse' || asked === step;
  const go = async () => {
    if (step === 'battery') await tracker.askBattery();
    else if (settings) await tracker.openSettings();
    else await tracker.ask();
    setAsked(step);
    setTimeout(refresh, 600);
  };
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="flex justify-center py-3 text-7xl"><Emoji e={step === 'battery' ? '⚡' : '📍'} /></div>
      <p className="text-[15px] leading-6">{text}</p>
      {settings && step !== 'battery' && (
        <ol className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2 text-sm font-bold">
          {PATH.map((p, i) => <li key={p} className="flex items-center gap-2"><span className="grid size-6 place-items-center rounded-full bg-brand text-xs text-white">{i + 1}</span>{p}</li>)}
        </ol>
      )}
      <Button className="mt-5 w-full" onClick={go}>{settings && step !== 'battery' ? '폰 설정 열기' : '계속'}</Button>
      <button type="button" onClick={onClose} className="mt-1 min-h-11 w-full font-semibold text-muted">나중에</button>
    </Sheet>
  );
}
