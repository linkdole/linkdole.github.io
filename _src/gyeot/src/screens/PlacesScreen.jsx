import { Bell, BellOff, ChevronRight, MapPin, Search } from 'lucide-react';
import { useState } from 'react';
import { whereText } from '../components/MemberCard.jsx';
import { MemoryTile, PlaceCover } from '../components/Memories.jsx';
import { Button, Card, Label } from '../components/ui.jsx';
import { useLive } from '../hooks/useLive.js';

const PAGE = 24;

/** 그 장소에 있는 사람들: ['민지 45분째', ...] */
export function peopleAt(place, members, locations, places, now) {
  return members
    .filter((m) => locations[m.id]?.place?.id === place.id)
    .map((m) => `${m.nickname} ${whereText(locations[m.id], places, now).split(' · ').pop()}`);
}

function Album({ store, groupId, onOpenMemory }) {
  const [count, setCount] = useState(PAGE);
  const list = useLive((cb, err) => store.subscribeAlbum(groupId, count, cb, err), null, [groupId, count]);
  if (!list) return <p className="py-10 text-center text-muted">불러오는 중</p>;
  if (!list.length) return <Card><p>장소를 눌러 사진이나 이모지와 짧은 메모를 남기면 여기에 모입니다.</p></Card>;
  return (
    <>
      <div className="grid grid-cols-2 gap-x-2 gap-y-4">
        {list.map((m) => <MemoryTile key={m.id} memory={m} showPlace onOpen={() => onOpenMemory(m)} />)}
      </div>
      {list.length === count && <Button tone="plain" className="mt-3 w-full" onClick={() => setCount(count + PAGE)}>더 보기</Button>}
    </>
  );
}

export default function PlacesScreen({ store, groupId, places, members, locations, now, onSearch, onPickOnMap, onOpenPlace, onOpenMemory }) {
  const [tab, setTab] = useState('list');
  return (
    <div className="h-full overflow-y-auto px-3 pt-[calc(16px+env(safe-area-inset-top))] pb-[calc(120px+env(safe-area-inset-bottom))]">
      <div className="mb-3 flex items-center justify-between px-1">
        <h1 className="text-xl font-bold">장소</h1>
        <div role="group" aria-label="보기 방식" className="flex rounded-full bg-card p-1">
          {[['list', '목록'], ['album', '앨범']].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={`h-10 rounded-full px-5 text-sm font-bold ${tab === id ? 'bg-deep text-white' : ''}`}>{label}</button>
          ))}
        </div>
      </div>
      {tab === 'album' ? <Album store={store} groupId={groupId} onOpenMemory={onOpenMemory} /> : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <section className="col-span-2 rounded-sheet bg-brand p-4 text-white">
              <div className="text-xs font-semibold">등록한 장소</div>
              <div className="font-number text-5xl leading-[52px]">{places.length}<span className="ml-1 font-sans text-[13px] font-semibold">곳</span></div>
              <p className="mt-1 text-[13px]">개수 제한이 없습니다</p>
            </section>
            <Button tone="plain" className="!px-2" onClick={onSearch}><Search size={18} /> 검색해서 추가</Button>
            <Button tone="plain" className="!px-2" onClick={onPickOnMap}><MapPin size={18} /> 지도에서 추가</Button>
          </div>
          {places.length === 0 ? (
            <Card className="mt-2"><p>집, 학교, 학원, 버스정류장을 등록하면 가족이 도착하고 출발할 때 알려 주고, 사진과 메모도 남길 수 있습니다.</p></Card>
          ) : (
            <Card className="mt-2 !py-1">
              {places.map((p) => {
                const people = peopleAt(p, members, locations, places, now);
                return (
                  <button key={p.id} type="button" onClick={() => onOpenPlace(p)} className="flex w-full items-center gap-3 border-b border-line py-3 text-left last:border-0">
                    <PlaceCover place={p} size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{p.name}</span>
                      <Label className="truncate">{people.length ? people.join(', ') : `반경 ${p.radius}m`}</Label>
                    </span>
                    {p.notify ? <Bell size={18} aria-label="알림 켜짐" /> : <BellOff size={18} className="text-muted" aria-label="알림 꺼짐" />}
                    <ChevronRight size={18} className="text-muted" />
                  </button>
                );
              })}
            </Card>
          )}
        </>
      )}
    </div>
  );
}
