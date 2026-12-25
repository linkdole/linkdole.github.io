import L from 'leaflet';
import { useEffect, useMemo, useRef } from 'react';
import { Circle, MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { DEFAULT_CENTER, STALE_MS, placeEmoji } from '../config.js';
import { splitByGap } from '../services/geo.js';
import { STATUS } from '../services/motion.js';

// 닉네임·장소 이름은 다른 사람이 쓴 글이므로 지도 HTML 에 넣기 전에 반드시 바꾼다
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const safeColor = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#56676A');

function MemberMarker({ member, loc, stale, selected, onSelect }) {
  const tag = stale ? '' : loc.status === 'still' ? '' : `<span>${Math.round(loc.speedKmh)}km/h</span>`;
  const label = `${member.nickname}, ${stale ? '연결 끊김' : STATUS[loc.status]?.label}`;
  const html = `<div class="pin ${stale ? 'stale' : ''} ${selected ? 'selected' : ''}" style="--c:${safeColor(member.color)}"><div class="pin-face">${esc(member.emoji)}</div><div class="pin-tag"><span>${esc(member.nickname)}</span>${tag}</div></div>`;
  const icon = useMemo(() => L.divIcon({ html, className: '', iconSize: [48, 48], iconAnchor: [24, 24] }), [html]);
  return <Marker position={[loc.lat, loc.lng]} icon={icon} title={label} alt={label} zIndexOffset={selected ? 1000 : 500} eventHandlers={{ click: onSelect }} />;
}

function PlaceMarker({ place, onSelect }) {
  const html = `<div class="place-dot">${placeEmoji(place.kind)}</div><div class="place-name">${esc(place.name)}</div>`;
  const icon = useMemo(() => L.divIcon({ html, className: '', iconSize: [30, 30], iconAnchor: [15, 15] }), [html]);
  return (
    <>
      <Circle center={[place.lat, place.lng]} radius={place.radius} interactive={false} pathOptions={{ color: '#0E5A60', weight: 1.5, fillColor: '#0E5A60', fillOpacity: 0.1 }} />
      <Marker position={[place.lat, place.lng]} icon={icon} title={place.name} alt={place.name} eventHandlers={{ click: onSelect }} />
    </>
  );
}

function DraftMarker({ draft, onMove }) {
  const html = `<div class="place-dot" style="border-color:#D9691F;width:38px;height:38px;font-size:20px">${placeEmoji(draft.kind)}</div>`;
  const icon = useMemo(() => L.divIcon({ html, className: '', iconSize: [38, 38], iconAnchor: [19, 19] }), [html]);
  return (
    <>
      <Circle center={[draft.lat, draft.lng]} radius={draft.radius} interactive={false} pathOptions={{ color: '#D9691F', weight: 3, dashArray: '2 8', fillColor: '#D9691F', fillOpacity: 0.15 }} />
      <Marker
        position={[draft.lat, draft.lng]}
        icon={icon}
        draggable
        zIndexOffset={2000}
        title="끌어서 위치 조정"
        eventHandlers={{ dragend: (e) => { const p = e.target.getLatLng(); onMove({ lat: p.lat, lng: p.lng }); } }}
      />
    </>
  );
}

function Events({ onLongPress, onDragStart }) {
  // contextmenu = 모바일 길게 누르기 / PC 오른쪽 클릭
  useMapEvents({
    contextmenu: (e) => onLongPress?.({ lat: e.latlng.lat, lng: e.latlng.lng }),
    dragstart: () => onDragStart?.(),
  });
  return null;
}

/** focus: { lat, lng, zoom? } 또는 { bounds: [[lat,lng],...] }, key 가 바뀔 때마다 이동. offsetY 는 하단 카드에 가려지는 높이 */
function Camera({ focus, offsetY, compact }) {
  const map = useMap();
  const first = useRef(true);
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  useEffect(() => {
    if (!focus) return;
    const animate = !first.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    first.current = false;
    if (focus.bounds) {
      const pad = compact ? { padding: [36, 36] } : { paddingTopLeft: [56, 96], paddingBottomRight: [112, offsetY + 48] };
      map.fitBounds(focus.bounds, { ...pad, maxZoom: 16, animate });
      return;
    }
    const zoom = focus.zoom || Math.max(map.getZoom(), 15);
    const p = map.project([focus.lat, focus.lng], zoom).add([0, offsetY / 2]);
    map.setView(map.unproject(p, zoom), zoom, { animate });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.key]);
  return null;
}

export default function LeafletMap({
  members = [], locations = {}, places = [], paths = {}, draft, focus, selectedId, now = Date.now(), offsetY = 0, compact = false,
  onSelectMember, onSelectPlace, onLongPress, onDraftMove, onDragStart, className = 'h-full w-full',
}) {
  return (
    <MapContainer center={DEFAULT_CENTER} zoom={14} zoomControl={false} className={className}>
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <Events onLongPress={onLongPress} onDragStart={onDragStart} />
      <Camera focus={focus} offsetY={offsetY} compact={compact} />
      {places.filter((p) => p.id !== draft?.id).map((p) => <PlaceMarker key={p.id} place={p} onSelect={() => onSelectPlace?.(p)} />)}
      {members.flatMap((m) =>
        splitByGap(paths[m.id] || []).filter((s) => s.length > 1).flatMap((seg) => {
          const line = seg.map((p) => [p.lat, p.lng]);
          return [
            <Polyline key={`${m.id}${seg[0].t}w`} positions={line} interactive={false} pathOptions={{ color: '#fff', weight: 9, opacity: 0.9 }} />,
            <Polyline key={`${m.id}${seg[0].t}`} positions={line} interactive={false} pathOptions={{ color: safeColor(m.color), weight: 5 }} />,
          ];
        }))}
      {members.filter((m) => locations[m.id]).map((m) => (
        <MemberMarker key={m.id} member={m} loc={locations[m.id]} stale={now - locations[m.id].updatedAt > STALE_MS} selected={selectedId === m.id} onSelect={() => onSelectMember?.(m.id)} />
      ))}
      {draft && <DraftMarker draft={draft} onMove={onDraftMove} />}
    </MapContainer>
  );
}
