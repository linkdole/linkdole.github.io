import { MapPin, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { nearSpots, searchSpots } from '../services/names.js';
import { searchPlaces } from '../services/placeSearch.js';
import { distanceLabel } from '../services/time.js';
import { Button, Sheet } from './ui.jsx';

/** 열자마자 가까운 곳이 보이고, 글자를 치는 대로 앱에 든 이름이 바로 나온다. [검색]을 누르면 인터넷에서도 찾는다 */
export default function SearchSheet({ near, onPick, onPickOnMap, onClose }) {
  const [q, setQ] = useState('');
  const [mine, setMine] = useState([]);
  const [web, setWeb] = useState({ kind: 'idle', list: [] });
  const field = useRef(null);
  const at = useRef(near);
  const word = q.trim();
  useEffect(() => {
    let live = true;
    setWeb({ kind: 'idle', list: [] });
    (word ? searchSpots(word, at.current) : nearSpots(at.current)).then((l) => live && setMine(l));
    return () => { live = false; };
  }, [word]);
  const submit = async (e) => {
    e.preventDefault();
    if (!word) return;
    field.current.blur();   // 키보드를 내려 결과를 넓게 보여 준다
    setWeb({ kind: 'busy', list: [] });
    try {
      const list = (await searchPlaces(word, near)).filter((r) => !mine.some((s) => s.name === r.name && Math.abs(s.lat - r.lat) < 0.005 && Math.abs(s.lng - r.lng) < 0.005));
      setWeb({ kind: 'done', list });
    } catch {
      setWeb({ kind: 'error', list: [] });
    }
  };
  const rows = [...mine.map((s) => ({ ...s, id: `s${s.name}${s.lat}`, address: near ? `여기에서 ${distanceLabel(s.d)}` : '' })), ...web.list];
  return (
    <Sheet title="장소 검색" tall onClose={onClose}>
      <form onSubmit={submit} className="flex gap-2">
        <input ref={field} autoFocus type="search" enterKeyHint="search" aria-label="장소 이름 또는 주소" placeholder="주소, 아파트, 가게 이름" value={q} onChange={(e) => setQ(e.target.value)} className="h-12 min-w-0 flex-1 rounded-card bg-paper px-4 text-base" />
        <Button type="submit" disabled={web.kind === 'busy'}><Search size={18} /> 검색</Button>
      </form>
      <div className="mt-3" aria-live="polite">
        {!word && rows.length > 0 && <h3 className="text-xs font-semibold text-muted">가까운 곳</h3>}
        {rows.map((r) => (
          <button key={r.id} type="button" onClick={() => onPick(r)} className="block w-full border-b border-line py-3 text-left">
            <span className="block font-bold">{r.title || r.name}</span>
            <span className="block text-[13px] leading-[18px] text-muted">{r.address}</span>
          </button>
        ))}
        {web.kind === 'busy' && <p className="py-4 text-muted">인터넷에서 더 찾는 중</p>}
        {web.kind === 'error' && <p className="py-4">검색 서버에 연결하지 못했습니다. 잠시 뒤 다시 누르거나 지도에서 골라 주세요.</p>}
        {web.kind === 'done' && !rows.length && <p className="py-4">검색 결과가 없습니다. 이름을 짧게 줄여 찾거나 지도에서 골라 주세요.</p>}
        {web.kind === 'idle' && word && !rows.length && <p className="py-4 text-muted">[검색]을 누르면 인터넷에서 찾습니다</p>}
        {!word && <p className="pt-3 text-[13px] text-muted">‘중앙로 105’, ‘서홍동 447’처럼 주소만 쳐도 됩니다</p>}
      </div>
      <Button tone="soft" className="mt-3 w-full" onClick={onPickOnMap}><MapPin size={18} /> 주소를 모르면 지도에서 고르기</Button>
    </Sheet>
  );
}
