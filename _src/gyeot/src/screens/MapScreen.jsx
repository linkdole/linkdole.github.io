import { ChevronDown, Hexagon, LocateFixed, Route, Search, Users } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import LeafletMap from '../components/LeafletMap.jsx';
import MemberCard from '../components/MemberCard.jsx';
import PlaceForm from '../components/PlaceForm.jsx';
import { SosButton } from '../components/Sos.jsx';
import { IconButton } from '../components/ui.jsx';
import { useLive } from '../hooks/useLive.js';
import { dayKey } from '../services/time.js';

export default function MapScreen({
  store, group, uid, members, locations, places, now, draft, onDraft, onSaveDraft, onDeleteDraft, onSearch, onSwitch, banner, focus, setFocus,
  selected, setSelected, view, setView, sosIds, bubbles, onOpenPlace, onQuick, onSos, toast,
}) {
  const today = dayKey(now);
  const points = useLive(
    (cb) => (view.path && selected ? store.subscribeDayTrack(group.id, selected, today, cb) : () => {}),
    [], [group.id, selected, view.path, today],
  );
  const visited = useLive((cb) => (view.scratch ? store.subscribeVisited(group.id, cb) : () => {}), {}, [group.id, view.scratch]);
  const member = members.find((m) => m.id === selected);

  const scratch = useMemo(
    // 한 사람을 고르면 그 사람 색, 아니면 가족 전체를 한 가지 색으로 합쳐서 깔끔하게
    () => {
      const cells = member ? visited[member.id] || [] : [...new Set(members.flatMap((m) => visited[m.id] || []))];
      return cells.length ? [{ id: member?.id || 'all', color: member?.color || '#D9691F', cells }] : [];
    },
    [member, members, visited],
  );
  const areaCount = scratch[0]?.cells.length || 0;

  const bottom = useRef(null);
  const [offsetY, setOffsetY] = useState(230);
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
  const fitted = useRef(false);
  useEffect(() => {
    if (!fitted.current && live.length && !draft) {
      fitted.current = true;
      if (!focus) goAll();
    }
  });

  const go = (id) => {
    setSelected(id);
    const loc = locations[id];
    if (loc) setFocus({ lat: loc.lat, lng: loc.lng, zoom: 16 });
  };
  const togglePath = () => {
    setView({ path: !view.path });
    if (!view.path && !selected) toast('가족을 누르면 오늘 발자취가 그려집니다');
  };

  return (
    <div className="relative h-full">
      <LeafletMap
        members={members} locations={locations} places={places} now={now}
        track={view.path && member && points.length > 1 ? { points, color: member.color } : null}
        scratch={view.scratch ? scratch : []} sosIds={sosIds} bubbles={bubbles}
        draft={draft} focus={focus} selectedId={selected} offsetY={offsetY}
        onSelectMember={go}
        onSelectPlace={(p) => !draft && onOpenPlace(p)}
        onTap={() => setSelected(null)}
        onLongPress={(p) => onDraft(draft ? { ...draft, ...p } : p)}
        onDraftMove={(p) => onDraft({ ...draft, ...p })}
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-[1000] px-3 pt-[calc(12px+env(safe-area-inset-top))]">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col items-start gap-2">
            <button type="button" onClick={onSwitch} className="pointer-events-auto flex h-12 max-w-full items-center gap-2 rounded-full bg-deep pr-3 pl-5 text-white">
              <span className="truncate text-lg font-bold">{group.name}</span>
              {store.isDemo && <span className="shrink-0 rounded-md bg-accent px-1.5 py-0.5 text-xs font-bold text-ink">체험</span>}
              <ChevronDown size={20} className="shrink-0" />
            </button>
            {view.scratch && (
              <p className="rounded-md bg-card px-3 py-1.5 text-[13px] font-semibold">
                {member ? `${member.nickname}, ` : ''}다녀온 동네 <span className="font-number text-lg leading-none">{areaCount}</span>칸
              </p>
            )}
            {banner}
          </div>
          <div className="pointer-events-auto flex shrink-0 flex-col gap-2">
            <IconButton label="장소 검색" onClick={onSearch}><Search size={21} /></IconButton>
            <IconButton label={view.path ? '오늘 발자취 숨기기' : '오늘 발자취 보기'} active={view.path} aria-pressed={view.path} onClick={togglePath}><Route size={21} /></IconButton>
            <IconButton label={view.scratch ? '다녀온 동네 숨기기' : '다녀온 동네 보기'} active={view.scratch} aria-pressed={view.scratch} onClick={() => setView({ scratch: !view.scratch })}><Hexagon size={21} /></IconButton>
            <IconButton label="가족 모두 보기" onClick={goAll}><Users size={21} /></IconButton>
            <IconButton label="내 위치로" onClick={() => go(uid)}><LocateFixed size={21} /></IconButton>
          </div>
        </div>
      </div>

      <div ref={bottom} className={`absolute inset-x-0 bottom-0 z-[1000] ${draft ? '' : 'pointer-events-none'}`}>
        {draft ? (
          <PlaceForm key={draft.id || 'new'} draft={draft} onChange={(patch) => onDraft({ ...draft, ...patch })} onSave={onSaveDraft} onDelete={onDeleteDraft} onCancel={() => onDraft(null)} />
        ) : (
          <>
            <div className="flex items-end justify-between gap-3 px-3 pb-1.5">
              {places.length ? <span /> : <p className="mb-1 rounded-md bg-deep px-3 py-1.5 text-[13px] font-semibold text-white">지도를 길게 누르면 장소가 등록됩니다</p>}
              {!sosIds.includes(uid) && <SosButton onSend={onSos} onTooShort={() => toast('SOS는 2초간 길게 눌러야 보내집니다')} />}
            </div>
            <div className="no-scrollbar pointer-events-auto flex snap-x scroll-px-3 gap-2 overflow-x-auto px-3 pt-1 pb-5">
              {members.map((m) => (
                <MemberCard key={m.id} member={m} loc={locations[m.id]} places={places} now={now} isMe={m.id === uid} selected={selected === m.id} onSelect={() => go(m.id)} onQuick={() => onQuick(m)} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
