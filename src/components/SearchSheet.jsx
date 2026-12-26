import { MapPin, Search } from 'lucide-react';
import { distanceLabel } from '../services/time.js';
import { useState } from 'react';
import { searchSpots } from '../services/names.js';
import { searchPlaces } from '../services/placeSearch.js';
import { Button, Sheet } from './ui.jsx';

export default function SearchSheet({ near, onPick, onPickOnMap, onClose }) {
  const [q, setQ] = useState('');
  const [state, setState] = useState({ kind: 'idle' });
  const submit = async (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    setState({ kind: 'busy' });
    // 앱에 들어 있는 이름을 먼저 보여 주고, 인터넷에서 찾은 것을 뒤에 붙인다
    const mine = (await searchSpots(q.trim(), near)).map((s) => ({ ...s, id: `s${s.name}${s.lat}`, address: near ? `여기에서 ${distanceLabel(s.d)}` : '' }));
    if (mine.length) setState({ kind: 'done', list: mine, more: true });
    try {
      const web = (await searchPlaces(q.trim(), near)).filter((r) => !mine.some((s) => s.name === r.name && Math.abs(s.lat - r.lat) < 0.005 && Math.abs(s.lng - r.lng) < 0.005));
      setState({ kind: 'done', list: [...mine, ...web] });
    } catch {
      setState(mine.length ? { kind: 'done', list: mine } : { kind: 'error' });
    }
  };
  return (
    <Sheet title="장소 검색" onClose={onClose}>
      <form onSubmit={submit} className="flex gap-2">
        <input autoFocus type="search" enterKeyHint="search" aria-label="장소 이름 또는 주소" placeholder="학교, 가게, 동네 이름" value={q} onChange={(e) => setQ(e.target.value)} className="h-12 min-w-0 flex-1 rounded-card bg-paper px-4 text-base" />
        <Button type="submit" disabled={state.kind === 'busy'}><Search size={18} /> 검색</Button>
      </form>
      <div className="mt-3 min-h-40" aria-live="polite">
        {state.kind === 'busy' && <p className="py-6 text-muted">찾는 중</p>}
        {state.kind === 'error' && <p className="py-6">검색 서버에 연결하지 못했습니다. 잠시 뒤 다시 누르거나 지도에서 골라 주세요.</p>}
        {state.kind === 'done' && !state.list.length && <p className="py-6">검색 결과가 없습니다. 이름을 짧게 줄여 찾거나 지도에서 골라 주세요.</p>}
        {state.kind === 'done' && state.list.map((r) => (
          <button key={r.id} type="button" onClick={() => onPick(r)} className="block w-full border-b border-line py-3 text-left last:border-0">
            <span className="block font-bold">{r.name}</span>
            <span className="block text-[13px] leading-[18px] text-muted">{r.address}</span>
          </button>
        ))}
        {state.kind === 'idle' && <p className="py-6 text-muted">주소를 몰라도 됩니다. 이름으로 안 나오면 지도에서 골라 주세요.</p>}
        {state.more && <p className="py-3 text-[13px] text-muted">더 찾는 중</p>}
      </div>
      <Button tone="soft" className="mt-2 w-full" onClick={onPickOnMap}><MapPin size={18} /> 지도에서 고르기</Button>
    </Sheet>
  );
}
