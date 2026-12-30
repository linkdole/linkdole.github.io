import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { holdSigns, SIGN_LAYERS } from '../mapStyle.js';
import { onSigns, SIGN_ZOOM, signsIn } from '../services/signs.js';

/** 도로 표지판: 보이는 만큼만 지도에 얹는다. 끄면 일방통행·화장실 표지도 함께 숨는다 */
export default function RoadSigns({ on, glRef }) {
  const map = useMap();
  useEffect(() => {
    let gl = null;
    let sight = null;
    const show = () => { for (const id of SIGN_LAYERS) if (gl?.getLayer(id) && (gl.getLayoutProperty(id, 'visibility') !== 'none') !== on) gl.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'); };
    const draw = () => {
      const b = map.getBounds().pad(0.15);
      const data = holdSigns(!on || map.getZoom() < SIGN_ZOOM - 0.3 ? null : signsIn({ south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() }));
      const now = data.features.map((f) => f.geometry.coordinates).join();
      if (now === sight) return;
      const s = gl?.getSource('signs');
      if (s) { sight = now; s.setData(data); }
    };
    // 지도 색이나 위성으로 바꾸면 그림이 새로 깔린다
    const again = () => { sight = null; show(); draw(); };
    const find = () => {
      if (gl || !glRef.current) return;
      gl = glRef.current;
      gl.on('style.load', again);
      if (gl.isStyleLoaded()) again(); else gl.once('idle', again);
    };
    find();
    const t = setInterval(() => { find(); if (gl) clearInterval(t); }, 500);
    map.on('moveend', draw);
    const off = onSigns(draw);
    return () => { clearInterval(t); map.off('moveend', draw); off(); try { gl?.off('style.load', again); } catch { /* 지도가 먼저 닫혔다 */ } };
  }, [map, glRef, on]);
  return null;
}
