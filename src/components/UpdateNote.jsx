import { Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { APP_VERSION } from '../config.js';
import { isAndroid } from '../native/bridge.js';
import { isNewer } from '../services/update.js';

const SITE = 'https://linkdole.github.io/kkiri-app/';
const KEY = 'kkiri.update.later';
const DAY = 86_400_000;

/** 안드로이드 앱은 스토어를 거치지 않아 저절로 바뀌지 않는다. 설치 페이지에 새 판이 있으면 지도 위에 알려 준다 */
export default function UpdateNote() {
  const [ver, setVer] = useState('');
  useEffect(() => {
    if (!isAndroid) return undefined;
    let last = 0;
    const look = async () => {
      if (document.hidden || Date.now() - last < DAY / 8) return;   // 앱으로 돌아올 때마다 보되 3시간에 한 번이면 된다
      last = Date.now();
      try {
        const { version } = await (await fetch(`${SITE}version.json?${last}`, { cache: 'no-store' })).json();
        const later = JSON.parse(localStorage.getItem(KEY) || 'null');
        setVer(isNewer(version, APP_VERSION) && !(later?.version === version && last - later.at < DAY) ? version : '');
      } catch { last = 0; /* 인터넷이 없으면 다음에 다시 본다 */ }
    };
    look();
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, []);
  if (!ver) return null;
  const close = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ version: ver, at: Date.now() })); } catch { /* 이번에만 닫힌다 */ }
    setVer('');
  };
  return (
    <div role="status" className="pointer-events-auto flex max-w-full items-center rounded-card bg-card pl-4 text-sm shadow-lg shadow-deep/20">
      <span className="font-semibold">새 버전 {ver}</span>
      <a href={SITE} target="_blank" rel="noopener noreferrer" className="ml-3 flex min-h-11 items-center gap-1 font-bold text-brand underline"><Download size={16} /> 받기</a>
      <button type="button" aria-label="내일 다시 알리기" onClick={close} className="grid size-11 place-items-center text-muted"><X size={18} /></button>
    </div>
  );
}
