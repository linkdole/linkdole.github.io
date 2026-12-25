import { Bell, BellOff, ChevronRight, MapPin, Search } from 'lucide-react';
import { Button, Card, Label } from '../components/ui.jsx';
import { placeEmoji } from '../config.js';
import { distanceM } from '../services/geo.js';

export default function PlacesScreen({ places, members, locations, onSearch, onPickOnMap, onEdit }) {
  return (
    <div className="h-full overflow-y-auto px-3 pt-[calc(16px+env(safe-area-inset-top))] pb-4">
      <h1 className="mb-3 px-1 text-xl font-bold">장소관리</h1>
      <div className="grid grid-cols-2 gap-2">
        <section className="col-span-2 rounded-sheet bg-brand p-4 text-white">
          <div className="text-xs font-semibold">등록한 장소</div>
          <div className="font-number text-5xl leading-[52px]">{places.length}<span className="ml-1 font-sans text-[13px] font-semibold">곳</span></div>
          <p className="mt-1 text-[13px]">개수 제한이 없습니다</p>
        </section>
        <Button tone="plain" onClick={onSearch}><Search size={18} /> 검색해서 추가</Button>
        <Button tone="plain" onClick={onPickOnMap}><MapPin size={18} /> 지도에서 추가</Button>
      </div>
      {places.length === 0 ? (
        <Card className="mt-2"><p>집, 학교, 학원, 정류장을 등록하면 가족이 도착하고 출발할 때 기록이 남습니다.</p></Card>
      ) : (
        <Card className="mt-2 !py-1">
          {places.map((p) => {
            const inside = members.filter((m) => locations[m.id] && distanceM(p, locations[m.id]) <= p.radius);
            return (
              <button key={p.id} type="button" onClick={() => onEdit(p)} className="flex w-full items-center gap-3 border-b border-line py-3 text-left last:border-0">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-paper text-xl">{placeEmoji(p.kind)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{p.name}</span>
                  <Label>반경 {p.radius}m{inside.length > 0 && `, 지금 ${inside.map((m) => m.nickname).join(', ')}`}</Label>
                </span>
                {p.notify ? <Bell size={18} aria-label="알림 켜짐" /> : <BellOff size={18} className="text-muted" aria-label="알림 꺼짐" />}
                <ChevronRight size={18} className="text-muted" />
              </button>
            );
          })}
        </Card>
      )}
    </div>
  );
}
