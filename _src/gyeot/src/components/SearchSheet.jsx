import { Search } from 'lucide-react';
import { useState } from 'react';
import { searchPlaces } from '../services/placeSearch.js';
import { Button, Sheet } from './ui.jsx';

export default function SearchSheet({ near, onPick, onClose }) {
  const [q, setQ] = useState('');
  const [state, setState] = useState({ kind: 'idle' });
  const submit = async (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    setState({ kind: 'busy' });
    try {
      setState({ kind: 'done', list: await searchPlaces(q.trim(), near) });
    } catch {
      setState({ kind: 'error' });
    }
  };
  return (
    <Sheet title="장소 검색" onClose={onClose}>
      <form onSubmit={submit} className="flex gap-2">
        <input autoFocus type="search" enterKeyHint="search" aria-label="장소 이름 또는 주소" placeholder="학교 이름, 도로명 주소" value={q} onChange={(e) => setQ(e.target.value)} className="h-12 min-w-0 flex-1 rounded-card bg-paper px-4 text-base" />
        <Button type="submit" disabled={state.kind === 'busy'}><Search size={18} /> 검색</Button>
      </form>
      <div className="mt-3 min-h-40" aria-live="polite">
        {state.kind === 'busy' && <p className="py-6 text-muted">찾는 중</p>}
        {state.kind === 'error' && <p className="py-6">검색 서버에 연결하지 못했습니다. 잠시 뒤 다시 누르거나, 지도에서 원하는 곳을 길게 눌러 추가하세요.</p>}
        {state.kind === 'done' && !state.list.length && <p className="py-6">검색 결과가 없습니다. 주소로 찾거나, 지도에서 원하는 곳을 길게 눌러 추가하세요.</p>}
        {state.kind === 'done' && state.list.map((r) => (
          <button key={r.id} type="button" onClick={() => onPick(r)} className="block w-full border-b border-line py-3 text-left last:border-0">
            <span className="block font-bold">{r.name}</span>
            <span className="block text-[13px] leading-[18px] text-muted">{r.address}</span>
          </button>
        ))}
        {state.kind === 'idle' && <p className="py-6 text-muted">아파트나 가게 이름으로 안 나오면 도로명 주소로 찾아 보세요.</p>}
      </div>
    </Sheet>
  );
}
