import { ChevronDown, LocateFixed, Route, Search, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import LeafletMap from '../components/LeafletMap.jsx';
import MemberCard from '../components/MemberCard.jsx';
import PlaceForm from '../components/PlaceForm.jsx';
import { IconButton } from '../components/ui.jsx';
import { RECENT_PATH_HOURS } from '../config.js';
import { useLive } from '../hooks/useLive.js';

export default function MapScreen({ store, group, uid, members, locations, places, now, draft, onDraft, onSaveDraft, onDeleteDraft, onSearch, onSwitch, banner, focus, setFocus }) {
  const [selected, setSelected] = useState(null);
  const [showPath, setShowPath] = useState(false);
  const [since] = useState(() => Date.now() - RECENT_PATH_HOURS * 3600_000);
  const paths = useLive((cb) => (showPath ? store.subscribeRecentTracks(group.id, since, cb) : () => {}), {}, [group.id, showPath]);
  const bottom = useRef(null);
  const [offsetY, setOffsetY] = useState(150);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setOffsetY(Math.round(e.contentRect.height)));
    ro.observe(bottom.current);
    return () => ro.disconnect();
  }, []);

  const live = members.filter((m) => locations[m.id]);
  const goAll = () => {
    setSelected(null);
    if (live.length) setFocus({ bounds: live.map((m) => [locations[m.id].lat, locations[m.id].lng]) });
  };
  // 그룹에 들어온 뒤 첫 위치가 오면 한 번만 전체 보기
  const fitted = useRef(null);
  useEffect(() => {
    if (fitted.current !== group.id && live.length && !draft) {
      fitted.current = group.id;
      if (!focus) goAll();
    }
  });

  const go = (id) => {
    setSelected(id);
    const loc = locations[id];
    if (loc) setFocus({ lat: loc.lat, lng: loc.lng, zoom: 16 });
  };

  return (
    <div className="relative h-full">
      <LeafletMap
        members={members} locations={locations} places={places} paths={paths} now={now}
        draft={draft} focus={focus} selectedId={selected} offsetY={offsetY}
        onSelectMember={go}
        onSelectPlace={(p) => !draft && onDraft(p)}
        onLongPress={(p) => onDraft(draft ? { ...draft, ...p } : p)}
        onDraftMove={(p) => onDraft({ ...draft, ...p })}
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-[1000] space-y-2 px-3 pt-[calc(12px+env(safe-area-inset-top))]">
        <div className="flex items-start justify-between gap-2">
          <button type="button" onClick={onSwitch} className="pointer-events-auto flex h-12 min-w-0 items-center gap-2 rounded-full bg-deep pr-3 pl-5 text-white">
            <span className="truncate text-lg font-bold">{group.name}</span>
            {store.isDemo && <span className="shrink-0 rounded-md bg-accent px-1.5 py-0.5 text-xs font-bold text-ink">체험</span>}
            <ChevronDown size={20} className="shrink-0" />
          </button>
          <div className="pointer-events-auto flex flex-col gap-2">
            <IconButton label="장소 검색" onClick={onSearch}><Search size={21} /></IconButton>
            <IconButton label={showPath ? '최근 경로 숨기기' : `최근 ${RECENT_PATH_HOURS}시간 경로 보기`} active={showPath} aria-pressed={showPath} onClick={() => setShowPath(!showPath)}><Route size={21} /></IconButton>
            <IconButton label="가족 모두 보기" onClick={goAll}><Users size={21} /></IconButton>
            <IconButton label="내 위치로" onClick={() => go(uid)}><LocateFixed size={21} /></IconButton>
          </div>
        </div>
        {banner}
      </div>

      <div ref={bottom} className="absolute inset-x-0 bottom-0 z-[1000]">
        {draft ? (
          <PlaceForm key={draft.id || 'new'} draft={draft} onChange={(patch) => onDraft({ ...draft, ...patch })} onSave={onSaveDraft} onDelete={onDeleteDraft} onCancel={() => onDraft(null)} />
        ) : (
          <>
            {!places.length && (
              <p className="mx-3 mb-2 w-fit rounded-md bg-deep px-3 py-1.5 text-[13px] font-semibold text-white">지도를 길게 누르면 장소가 등록됩니다</p>
            )}
            <div className="no-scrollbar flex snap-x scroll-px-3 gap-2 overflow-x-auto px-3 pt-1 pb-5">
              {members.map((m) => (
                <MemberCard key={m.id} member={m} loc={locations[m.id]} places={places} now={now} isMe={m.id === uid} selected={selected === m.id} onSelect={() => go(m.id)} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
