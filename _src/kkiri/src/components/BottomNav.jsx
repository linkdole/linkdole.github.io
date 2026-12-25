import { useId } from 'react';

/** 지도 위에 뜨는 단추 3개. 가운데는 지도에서는 '가족', 다른 화면에서는 '지도'로 돌아가기 */
const PATHS = {
  places: <><path d="M12 2.2a7.3 7.3 0 0 0-7.3 7.3c0 5.1 5.6 10.6 6.8 11.8a.75.75 0 0 0 1 0c1.2-1.2 6.8-6.7 6.8-11.8A7.3 7.3 0 0 0 12 2.2Zm0 10.1a2.9 2.9 0 1 1 0-5.8 2.9 2.9 0 0 1 0 5.8Z" /></>,
  history: <path d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm1.3 9 3.3 2.7a1.25 1.25 0 0 1-1.6 1.9l-3.8-3.1a1.25 1.25 0 0 1-.45-1V7a1.25 1.25 0 0 1 2.5 0v4.5Z" />,
  family: <path d="M5.5 3h13A3.5 3.5 0 0 1 22 6.5v7a3.5 3.5 0 0 1-3.5 3.5h-3.9l-1.9 3.5a.8.8 0 0 1-1.4 0L9.4 17H5.5A3.5 3.5 0 0 1 2 13.5v-7A3.5 3.5 0 0 1 5.5 3Zm2 5.7a1.35 1.35 0 1 0 0 2.7 1.35 1.35 0 0 0 0-2.7Zm4.5 0a1.35 1.35 0 1 0 0 2.7 1.35 1.35 0 0 0 0-2.7Zm4.5 0a1.35 1.35 0 1 0 0 2.7 1.35 1.35 0 0 0 0-2.7Z" />,
  map: <path d="M8.2 3.3 3 5.4a1 1 0 0 0-.6.9v13a1 1 0 0 0 1.4.9l4.4-1.8V3.3Zm1.6 0v15.1l4.4 2.3V5.6L9.8 3.3Zm6 2.3v15.1l5.2-2.1a1 1 0 0 0 .6-.9v-13a1 1 0 0 0-1.4-.9l-4.4 1.8Z" />,
};

function Side({ id, label, active, onClick }) {
  const g = useId();
  return (
    <button type="button" aria-current={active ? 'page' : undefined} onClick={onClick}
      className={`pointer-events-auto flex size-[62px] flex-col items-center justify-center rounded-[24px] text-[11px] leading-[14px] font-bold shadow-lg shadow-deep/40 transition-transform active:scale-90 ${active ? 'bg-accent text-ink' : 'bg-deep text-[#F9DFC4]'}`}>
      <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true">
        <defs><linearGradient id={g} x1="0" y1="0" x2=".7" y2="1"><stop stopColor="#FBE9D2" /><stop offset="1" stopColor="#F0954B" /></linearGradient></defs>
        <g fill={active ? '#14262A' : `url(#${g})`} fillRule="evenodd">{PATHS[id]}</g>
      </svg>
      {label}
    </button>
  );
}

export default function BottomNav({ tab, onTab, onFamily }) {
  const onMap = tab === 'map';
  return (
    <>
      {!onMap && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[1050] h-32 bg-gradient-to-t from-paper via-paper/85 to-transparent" />}
      <nav aria-label="메뉴" className="pointer-events-none absolute inset-x-0 bottom-[calc(14px+env(safe-area-inset-bottom))] z-[1100] flex items-center justify-center gap-7">
        <Side id="places" label="장소" active={tab === 'places'} onClick={() => onTab('places')} />
        <button type="button" onClick={onMap ? onFamily : () => onTab('map')}
          className="pointer-events-auto flex size-[78px] flex-col items-center justify-center rounded-[28px] bg-gradient-to-br from-[#FBE3C4] to-[#EE8A3C] text-[13px] leading-4 font-bold text-deep shadow-xl shadow-deep/40 transition-transform active:scale-90">
          <svg viewBox="0 0 24 24" className="size-10 fill-deep" fillRule="evenodd" aria-hidden="true">{PATHS[onMap ? 'family' : 'map']}</svg>
          {onMap ? '가족' : '지도'}
        </button>
        <Side id="history" label="이력" active={tab === 'history'} onClick={() => onTab('history')} />
      </nav>
    </>
  );
}
