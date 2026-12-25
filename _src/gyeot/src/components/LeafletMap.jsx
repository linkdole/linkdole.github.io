import L from 'leaflet';
import { useEffect, useMemo, useRef } from 'react';
import { Circle, CircleMarker, MapContainer, Marker, Polygon, Polyline, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { DEFAULT_CENTER, STALE_MS, placeEmoji } from '../config.js';
import { splitByGap } from '../services/geo.js';
import { cellRing } from '../services/hexGrid.js';
import { STATUS } from '../services/motion.js';

// 닉네임·장소 이름·한마디는 다른 사람이 쓴 글이므로 지도 HTML 에 넣기 전에 반드시 바꾼다
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const safeColor = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#56676A');
const safePhoto = (c) => (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(c || '') ? c : null);

function MemberMarker({ member, loc, stale, selected, sos, bubble, onSelect }) {
  const speed = stale || loc.status === 'still' ? '' : `<span>${Math.round(loc.speedKmh)}km/h</span>`;
  const low = loc.battery != null && loc.battery <= 20 && !loc.charging;
  const battery = loc.battery == null ? '' : `<div class="pin-battery ${low ? 'low' : ''}">${loc.charging ? '⚡' : ''}${Number(loc.battery)}%</div>`;
  const label = `${member.nickname}, ${sos ? 'SOS, ' : ''}${stale ? '연결 끊김' : STATUS[loc.status]?.label}`;
  const html = `<div class="pin ${stale ? 'stale' : ''} ${selected ? 'selected' : ''} ${sos ? 'sos' : ''}" style="--c:${safeColor(member.color)}">${bubble ? `<div class="pin-bubble">${esc(bubble)}</div>` : ''}<div class="pin-face">${esc(member.emoji)}</div>${battery}<div class="pin-tag"><span>${esc(member.nickname)}</span>${speed}</div></div>`;
  const icon = useMemo(() => L.divIcon({ html, className: '', iconSize: [48, 48], iconAnchor: [24, 24] }), [html]);
  return <Marker position={[loc.lat, loc.lng]} icon={icon} title={label} alt={label} zIndexOffset={sos ? 1500 : selected ? 1000 : 500} eventHandlers={{ click: onSelect }} />;
}

function PlaceMarker({ place, onSelect }) {
  const cover = safePhoto(place.cover);
  const html = `<div class="place-dot ${cover ? 'photo' : ''}">${cover ? `<img src="${cover}" alt="">` : placeEmoji(place.kind)}</div><div class="place-name">${esc(place.name)}</div>`;
  const size = cover ? 42 : 30;
  const icon = useMemo(() => L.divIcon({ html, className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2] }), [html, size]);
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

/** 오늘의 발자취: 흰 테두리를 두른 한 줄 + 출발점 */
function Track({ points, color }) {
  const c = safeColor(color);
  const segs = splitByGap(points, 3 * 3600_000).filter((s) => s.length > 1);
  if (!segs.length) return null;
  const lines = segs.map((s) => s.map((p) => [p.lat, p.lng]));
  const round = { lineCap: 'round', lineJoin: 'round' };
  return (
    <>
      <Polyline positions={lines} interactive={false} pathOptions={{ color: '#fff', weight: 9, opacity: 0.95, ...round }} />
      <Polyline positions={lines} interactive={false} pathOptions={{ color: c, weight: 5, ...round }} />
      <CircleMarker center={lines[0][0]} radius={6} interactive={false} pathOptions={{ color: c, weight: 4, fillColor: '#fff', fillOpacity: 1 }} />
    </>
  );
}

function Scratch({ cells, color }) {
  const rings = useMemo(() => cells.map((k) => [cellRing(k)]), [cells]);
  return <Polygon positions={rings} interactive={false} pathOptions={{ color: '#fff', weight: 1.5, opacity: 0.7, fillColor: safeColor(color), fillOpacity: 0.38 }} />;
}

function Events({ onLongPress, onTap }) {
  // contextmenu = 모바일 길게 누르기 / PC 오른쪽 클릭
  useMapEvents({
    contextmenu: (e) => onLongPress?.({ lat: e.latlng.lat, lng: e.latlng.lng }),
    click: () => onTap?.(),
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
    const p = map.unproject(map.project([focus.lat, focus.lng], zoom).add([0, offsetY / 2]), zoom);
    if (animate) map.flyTo(p, zoom, { duration: 0.8 });
    else map.setView(p, zoom, { animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.key]);
  return null;
}

export default function LeafletMap({
  members = [], locations = {}, places = [], track, scratch = [], sosIds = [], bubbles = {}, draft, focus, selectedId, now = Date.now(),
  offsetY = 0, compact = false, onSelectMember, onSelectPlace, onLongPress, onDraftMove, onTap, className = 'h-full w-full',
}) {
  return (
    <MapContainer center={DEFAULT_CENTER} zoom={14} zoomControl={false} className={className}>
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <Events onLongPress={onLongPress} onTap={onTap} />
      <Camera focus={focus} offsetY={offsetY} compact={compact} />
      {scratch.map((s) => <Scratch key={s.id} cells={s.cells} color={s.color} />)}
      {places.filter((p) => p.id !== draft?.id).map((p) => <PlaceMarker key={p.id} place={p} onSelect={() => onSelectPlace?.(p)} />)}
      {track && <Track points={track.points} color={track.color} />}
      {members.filter((m) => locations[m.id]).map((m) => (
        <MemberMarker key={m.id} member={m} loc={locations[m.id]} stale={now - locations[m.id].updatedAt > STALE_MS} selected={selectedId === m.id}
          sos={sosIds.includes(m.id)} bubble={bubbles[m.id]} onSelect={() => onSelectMember?.(m.id)} />
      ))}
      {draft && <DraftMarker draft={draft} onMove={onDraftMove} />}
    </MapContainer>
  );
}
