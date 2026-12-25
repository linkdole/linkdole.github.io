import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { WEATHER_LABEL, getWeather } from '../services/weather.js';

const ICON = { sun: Sun, partly: CloudSun, cloud: Cloud, fog: CloudFog, storm: CloudLightning, snow: CloudSnow, rain: CloudRain };

/** 그룹 이름 옆의 작은 날씨. 못 받아 오면 아무것도 보이지 않는다 */
export default function WeatherChip({ at, now, className = '' }) {
  const [w, setW] = useState(null);
  const spot = at ? `${at.lat.toFixed(2)},${at.lng.toFixed(2)}` : '';
  const slot = Math.floor(now / (20 * 60_000));
  useEffect(() => {
    if (!spot) return undefined;
    let live = true;
    const [lat, lng] = spot.split(',').map(Number);
    getWeather({ lat, lng }).then((v) => live && setW(v)).catch(() => {});
    return () => { live = false; };
  }, [spot, slot]);
  if (!w) return null;
  const Icon = ICON[w.kind];
  return (
    <span role="img" aria-label={`지금 날씨 ${WEATHER_LABEL[w.kind]}, ${w.temp}도`} className={`flex h-11 shrink-0 items-center gap-1 rounded-full bg-card px-3 text-ink ${className}`}>
      <Icon size={19} className="text-accent" /><span className="font-number text-[17px] leading-none">{w.temp}°</span>
    </span>
  );
}
