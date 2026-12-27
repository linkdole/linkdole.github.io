import { Check, Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { APP_VERSION } from '../config.js';
import { isAndroid, isNative } from '../native/bridge.js';
import { needStore, onNeedStore } from '../services/live.js';

const SITE = isAndroid ? 'https://linkdole.github.io/kkiri-app/' : 'https://beta.itunes.apple.com/v1/app/6852109312'; // 아이폰은 TestFlight 가 열린다
const KEY = 'kkiri.update.later';
const SEEN = 'kkiri.version';
const DAY = 86_400_000;
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* 이번에만 */ } };

/** 화면은 저절로 바뀐다(services/live.js). 바뀐 뒤 한 번 알려 주고, 앱을 새로 받아야 할 때만 '받기'를 보여 준다 */
export default function UpdateNote() {
  const [ver, setVer] = useState(needStore);
  const [fresh, setFresh] = useState(() => isNative && read(SEEN) && read(SEEN) !== APP_VERSION);
  const [later, setLater] = useState(() => JSON.parse(read(KEY) || 'null'));
  useEffect(() => onNeedStore(setVer), []);
  useEffect(() => {
    if (isNative) write(SEEN, APP_VERSION);
    const t = setTimeout(() => setFresh(false), 6000);
    return () => clearTimeout(t);
  }, []);
  const box = 'pointer-events-auto flex max-w-full items-center rounded-card bg-card text-sm shadow-lg shadow-deep/20';
  if (fresh) return <div role="status" className={`${box} min-h-11 gap-1.5 px-4 font-semibold`}><Check size={16} className="text-brand" />새 버전 {APP_VERSION.slice(1)}로 바뀌었습니다</div>;
  if (!ver || (later?.version === ver && Date.now() - later.at < DAY)) return null;
  const close = () => { const v = { version: ver, at: Date.now() }; write(KEY, JSON.stringify(v)); setLater(v); };
  return (
    <div role="status" className={`${box} pl-4`}>
      <span className="font-semibold">새 버전 {ver}</span>
      <a href={SITE} target="_blank" rel="noopener noreferrer" className="ml-3 flex min-h-11 items-center gap-1 font-bold text-brand underline"><Download size={16} /> 받기</a>
      <button type="button" aria-label="내일 다시 알리기" onClick={close} className="grid size-11 place-items-center text-muted"><X size={18} /></button>
    </div>
  );
}
