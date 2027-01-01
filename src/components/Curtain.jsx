import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// index.html 의 캐릭터가 흔들리기 시작한 때. 화면이 바뀌어도 이어서 흔들리게 맞춘다
const swayOf = (img) => img?.getAnimations?.()[0];
const began = swayOf(document.querySelector('.wait img'))?.startTime;

/** 여는 화면. index.html 에도 같은 것이 있어 앱이 켜지는 첫 순간부터 보인다 */
export function Wait({ className = '' }) {
  const img = useRef(null);
  useLayoutEffect(() => {
    const a = swayOf(img.current);
    if (a) a.startTime = began ?? 0;
  }, []);
  return <main className={`wait ${className}`}><img ref={img} src="./wait.webp" alt="" width="308" height="780" /><p>잠시만요</p></main>;
}

const drawn = () => {
  const sat = document.querySelector('.leaflet-sat-pane');
  return Boolean(document.querySelector('.leaflet-container[data-drawn]')) && (!sat || Boolean(sat.querySelector('.leaflet-tile-loaded')));
};
let opened = false;

/**
 * 앱을 켤 때 한 번, 가족 자료와 지도 그림이 다 올 때까지 여는 화면으로 덮어 둔다. 그 전에는 까만 바탕에 첫 사용자용 안내가 번쩍한다.
 * 자료가 온 뒤 1.2초, 아무리 늦어도 3초면 걷는다 (인터넷이 없어도 갇히지 않게)
 * @param ready 가족·위치·장소 자료가 왔는가
 */
export default function Curtain({ ready, skip }) {
  const [step, setStep] = useState(opened || skip ? 'gone' : 'on');
  useEffect(() => { opened = true; const t = setTimeout(() => setStep((s) => (s === 'on' ? 'off' : s)), 3000); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (!ready || step !== 'on') return undefined;
    const from = Date.now();
    const t = setInterval(() => { if (drawn() || Date.now() - from > 1200) setStep('off'); }, 50);
    return () => clearInterval(t);
  }, [ready, step]);
  useEffect(() => {
    if (step !== 'off') return undefined;
    const t = setTimeout(() => setStep('gone'), 260);
    return () => clearTimeout(t);
  }, [step]);
  return step === 'gone' ? null : <Wait className={`curtain ${step}`} />;
}
