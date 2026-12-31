import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Sun, Sunrise, Sunset, Umbrella } from 'lucide-react';
import { useEffect, useState } from 'react';
import { clock } from '../services/time.js';
import { AIR, airStep, WEATHER_LABEL, getWeather, wetNews } from '../services/weather.js';
import { Sheet } from './ui.jsx';

const ICON = { sun: Sun, partly: CloudSun, cloud: Cloud, fog: CloudFog, storm: CloudLightning, snow: CloudSnow, rain: CloudRain };

function Dust({ name, value, which }) {
  if (!Number.isFinite(value)) return null;
  const a = AIR[airStep(which, value)];
  return <li className="rounded-card bg-paper px-4 py-3"><span className="block text-[14px] font-semibold text-muted">{name}</span><span className="text-[22px] leading-8 font-extrabold" style={{ color: a.color }}>{a.label}</span><span className="ml-2 font-number text-[17px]">{Math.round(value)}</span></li>;
}

function WeatherSheet({ w, now, onClose }) {
  const Big = ICON[w.kind];
  const [today, next] = w.days;
  const hours = w.hours.filter((h) => h.at + 3600_000 > now).slice(0, 13);
  return (
    <Sheet title="지금 있는 동네 날씨" onClose={onClose}>
      <div className="flex items-center gap-4">
        <Big size={54} className="shrink-0 text-accent" />
        <span className="font-number text-[56px] leading-none">{w.temp}°</span>
        <span className="text-[16px] leading-6 font-bold">{WEATHER_LABEL[w.kind]}{today && <span className="block text-[14px] font-semibold text-muted">낮 {today.max}°, 밤 {today.min}°</span>}</span>
      </div>
      <p className="mt-3 flex items-center gap-2 rounded-card bg-tint px-4 py-3 text-[16px] font-bold"><Umbrella size={20} className="shrink-0 text-brand" />{wetNews(w, now).text}</p>
      <ul aria-label="시간마다" className="mt-3 flex gap-1 overflow-x-auto pb-1">
        {hours.map((h, i) => { const I = ICON[h.kind]; return <li key={h.at} className="flex w-[52px] shrink-0 flex-col items-center gap-1 text-[13px] font-semibold"><span className="text-muted">{i ? `${new Date(h.at).getHours()}시` : '지금'}</span><I size={22} className="text-accent" /><span className="font-number text-[17px] leading-5">{i ? h.temp : w.temp}°</span><span className={h.chance >= 50 ? 'text-brand' : 'text-muted'}>{h.chance}%</span></li>; })}
      </ul>
      {w.air && <ul className="mt-3 grid grid-cols-2 gap-2"><Dust name="초미세먼지" value={w.air.pm25} which={0} /><Dust name="미세먼지" value={w.air.pm10} which={1} /></ul>}
      {today && (
        <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px] font-bold">
          <span className="flex items-center gap-1.5"><Sunrise size={20} className="text-accent" />{now > today.rise && next ? `내일 해 뜸 ${clock(next.rise)}` : `해 뜸 ${clock(today.rise)}`}</span>
          <span className="flex items-center gap-1.5"><Sunset size={20} className="text-accent" />{now > today.set && next ? `내일 해 짐 ${clock(next.set)}` : `해 짐 ${clock(today.set)}`}</span>
        </p>
      )}
      <p className="mt-3 text-[12px] leading-[17px] text-muted">시간 밑의 %는 비나 눈이 올 확률입니다. 미세먼지는 측정소 값이 아니라 예보 모델로 계산한 값이라 실제와 다를 수 있습니다. 자료 Open-Meteo, CAMS</p>
    </Sheet>
  );
}

/** 동네 이름 아래의 작은 날씨와 미세먼지. 못 받아 오면 아무것도 보이지 않는다 */
export default function WeatherChip({ at, now, className = '' }) {
  const [w, setW] = useState(null);
  const [open, setOpen] = useState(false);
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
  const air = w.air && AIR[w.air.step];
  const umbrella = wetNews(w, now).soon;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`지금 날씨 ${WEATHER_LABEL[w.kind]}, ${w.temp}도${air ? `, 미세먼지 ${air.label}` : ''}${umbrella ? ', 우산 필요' : ''}`} className={`pointer-events-auto flex h-11 shrink-0 items-center gap-1 rounded-full bg-card px-3 text-ink transition-transform active:scale-95 ${className}`}>
        <Icon size={19} className="text-accent" /><span className="font-number text-[17px] leading-none">{w.temp}°</span>
        {umbrella && <Umbrella size={17} className="ml-0.5 text-brand" />}
        {air && <span className="ml-1 text-[13px] font-extrabold" style={{ color: air.color }}>{air.label}</span>}
      </button>
      {open && <WeatherSheet w={w} now={now} onClose={() => setOpen(false)} />}
    </>
  );
}
