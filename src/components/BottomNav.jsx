import { face3d } from './ui.jsx';

/** 지도 위에 뜨는 단추 3개(글씨까지 그림). 가운데 [지도]는 언제나 지도의 내 자리로 간다 */
function Side({ pic, label, active, onClick }) {
  return <button type="button" aria-label={label} aria-current={active ? 'page' : undefined} onClick={onClick} style={face3d(pic)} className={`pointer-events-auto size-[66px] rounded-[27px] shadow-lg shadow-deep/40 transition-transform active:scale-90 ${active ? 'ring-[3.5px] ring-accent' : ''}`} />;
}

export default function BottomNav({ tab, onTab, onMap }) {
  return (
    <>
      {tab !== 'map' && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[1050] h-32 bg-gradient-to-t from-paper via-paper/85 to-transparent" />}
      <nav aria-label="메뉴" className="pointer-events-none absolute inset-x-0 bottom-[calc(12px+env(safe-area-inset-bottom))] z-[1100] flex items-center justify-center gap-6">
        <Side pic="nav-place" label="장소" active={tab === 'places'} onClick={() => onTab('places')} />
        <button type="button" aria-label="지도" aria-current={tab === 'map' ? 'page' : undefined} onClick={onMap} style={face3d('nav-map')}
          className="pointer-events-auto size-[82px] rounded-[34px] shadow-xl shadow-deep/40 transition-transform active:scale-90" />
        <Side pic="nav-log" label="이력" active={tab === 'history'} onClick={() => onTab('history')} />
      </nav>
    </>
  );
}
