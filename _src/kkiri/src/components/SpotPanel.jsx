import { Crosshair } from 'lucide-react';
import { useAddress } from '../hooks/useAddress.js';
import { FIXED, SECTION, TRAP } from '../services/pins.js';
import { Button } from './ui.jsx';

/** 장소 등록 첫 단계의 아래 창. 창 높이가 바뀌면 지도가 흔들리므로 줄마다 높이를 정해 둔다 */
export default function SpotPanel({ draft, demo, me, onJump, onDone, onTrap, onSectionEnd, onCancel }) {
  const address = useAddress(draft, !demo);
  const near = draft.near || [];
  return (
    <div className="bg-card px-4 pt-4 pb-4">
      <h2 className="text-xl leading-7 font-bold">{draft.secFrom ? '구간단속이 끝나는 곳에 핀을 맞추세요' : '지도를 밀어 핀을 맞추세요'}</h2>
      <p className="h-[22px] truncate text-[15px] leading-[22px] font-semibold text-brand">{draft.name || address || '원하는 곳을 한 번 눌러도 됩니다'}</p>
      {draft.secFrom ? <p className="mt-2 mb-3 text-[14px] leading-5 text-muted">차가 가는 방향의 도로 위에 맞춰 주세요. 넣으면 앱이 시작점에서 여기까지 도로를 따라 거리를 잽니다.</p> : <div className="no-scrollbar -mx-4 mt-2 mb-3 flex h-11 items-center gap-1.5 overflow-x-auto px-4">
        {near.length ? near.map((s) => (
          <button key={s.name} type="button" aria-pressed={draft.name === s.name} onClick={() => onJump({ ...s, name: s.name.slice(0, 20) })}
            className={`h-11 shrink-0 rounded-full px-4 text-[15px] font-bold whitespace-nowrap ${draft.name === s.name ? 'bg-brand text-white' : 'bg-tint text-ink'}`}>{s.name}</button>
        )) : <span className="text-[13px] text-muted">핀 가까이에 가게나 건물이 있으면 이름이 나옵니다</span>}
      </div>}
      <div className="flex gap-2">
        <Button tone="soft" onClick={onCancel}>취소</Button>
        {me && <Button tone="soft" className="!px-4" onClick={() => onJump({ lat: me.lat, lng: me.lng })}><Crosshair size={18} /> 내 위치</Button>}
        <Button className="flex-1 !px-2" disabled={draft.busy} onClick={draft.secFrom ? onSectionEnd : onDone}>{draft.secFrom ? draft.busy ? '도로를 잇는 중' : '여기가 끝' : '여기로 정하기'}</Button>
      </div>
      {onTrap && !draft.secFrom && <div className="mt-3 border-t border-line pt-2.5">
        <p className="mb-1.5 text-[13px] font-semibold text-muted">단속 카메라로 넣기</p>
        <div className="grid grid-cols-3 gap-1.5">
          <button type="button" onClick={() => onTrap(FIXED)} className="flex min-h-12 items-center justify-center gap-2 rounded-card bg-paper font-bold"><span className="cam" aria-hidden="true"><i /></span>고정식</button>
          <button type="button" onClick={() => onTrap(TRAP)} className="flex min-h-12 items-center justify-center gap-2 rounded-card bg-paper font-bold"><span className="trap !w-[30px]" aria-hidden="true"><i /></span>이동식</button>
          <button type="button" onClick={() => onTrap(SECTION)} className="flex min-h-12 items-center justify-center rounded-card bg-paper font-bold">구간 시작</button>
        </div>
      </div>}
    </div>
  );
}
