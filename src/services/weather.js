/** 지금 있는 동네의 날씨와 미세먼지. Open-Meteo(무료, 키 없음)에 1km 남짓으로 뭉갠 좌표만 보낸다 */
const KEEP_MS = 20 * 60_000;
const cache = new Map();

export const weatherKind = (code) => (code === 0 ? 'sun' : code <= 2 ? 'partly' : code === 3 ? 'cloud' : code <= 48 ? 'fog' : code >= 95 ? 'storm' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow' : 'rain');
export const WEATHER_LABEL = { sun: '맑음', partly: '구름 조금', cloud: '흐림', fog: '안개', storm: '천둥번개', snow: '눈', rain: '비' };

/** 환경부 기준 네 단계. [초미세먼지(PM2.5), 미세먼지(PM10)]의 단계별 윗값 */
const STEPS = [[15, 35, 75], [30, 80, 150]];
export const AIR = [{ label: '좋음', color: '#3f7d2e' }, { label: '보통', color: '#7a6420' }, { label: '나쁨', color: '#c2500c' }, { label: '매우 나쁨', color: '#c3161c' }];
export const airStep = (which, v) => { const i = STEPS[which].findIndex((top) => Math.round(v) <= top); return i < 0 ? 3 : i; };
/** 둘 가운데 나쁜 쪽으로 말한다 */
export function airOf(pm25, pm10) {
  const known = [[0, pm25], [1, pm10]].filter(([, v]) => Number.isFinite(v));
  return known.length ? { pm25, pm10, step: Math.max(...known.map(([w, v]) => airStep(w, v))) } : null;
}

/** 해가 떠 있는 때인지. 자료가 없으면 시각으로 어림한다 */
export const isDay = (days, at) => (days.length ? days.some((d) => at >= d.rise && at < d.set) : new Date(at).getHours() >= 6 && new Date(at).getHours() < 19);

const WET = ['rain', 'snow', 'storm'];
const hourName = (ms, now) => {
  const [d, t] = [new Date(ms), new Date(now)];
  const h = d.getHours();
  return `${d.getDate() === t.getDate() ? '' : '내일 '}${h < 6 ? '새벽' : h < 12 ? '오전' : h < 18 ? '오후' : '저녁'} ${h % 12 || 12}시`;
};
/** 앞으로 12시간의 비·눈 (순수 함수). hours: [{ at, kind, chance, mm }] */
export function wetNews(w, now) {
  const next = w.hours.filter((h) => h.at + 3600_000 > now && h.at < now + 12 * 3600_000);
  const wet = (h) => WET.includes(h.kind) && h.mm >= 0.1 && h.chance >= 50;
  if (WET.includes(w.kind)) {
    const dry = next.find((h, i) => i > 0 && !wet(h) && !(next[i + 1] && wet(next[i + 1])));
    const what = w.kind === 'snow' ? '눈' : '비';
    const again = dry && next.find((h) => h.at > dry.at && wet(h));
    if (again) return { soon: true, text: `${what}${w.kind === 'snow' ? '이' : '가'} ${hourName(dry.at, now)}쯤 그쳤다가 ${hourName(again.at, now)}쯤 다시 옵니다` };
    return { soon: true, text: dry ? `${what}${w.kind === 'snow' ? '은' : '는'} ${hourName(dry.at, now)}쯤 그칩니다` : `${what}${w.kind === 'snow' ? '이' : '가'} 한동안 이어집니다` };
  }
  const first = next.find((h) => h.at > now && wet(h));
  if (!first) return { soon: false, text: '12시간 안에는 비 소식이 없습니다' };
  return { soon: first.at < now + 6 * 3600_000, text: first.kind === 'snow' ? `${hourName(first.at, now)}쯤 눈이 옵니다. 길을 조심하세요` : `${hourName(first.at, now)}쯤 비가 옵니다. 우산 챙기세요` };
}

const ask = async (url) => { const res = await fetch(url); if (!res.ok) throw new Error(`weather ${res.status}`); return res.json(); };
export async function getWeather({ lat, lng }) {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const old = cache.get(key);
  if (old && Date.now() - old.at < KEEP_MS) return old.value;
  const [a, b] = key.split(',');
  const at = `latitude=${a}&longitude=${b}&timezone=auto&timeformat=unixtime`;
  const [f, air] = await Promise.all([
    ask(`https://api.open-meteo.com/v1/forecast?${at}&current=temperature_2m,weather_code&hourly=temperature_2m,weather_code,precipitation_probability,precipitation&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min&forecast_days=2`),
    ask(`https://air-quality-api.open-meteo.com/v1/air-quality?${at}&current=pm10,pm2_5`).catch(() => null),
  ]);
  const { current, hourly: h, daily: d } = f;
  const value = {
    temp: Math.round(current.temperature_2m), kind: weatherKind(current.weather_code),
    hours: (h?.time || []).map((t, i) => ({ at: t * 1000, temp: Math.round(h.temperature_2m[i]), kind: weatherKind(h.weather_code[i]), chance: h.precipitation_probability?.[i] ?? 0, mm: h.precipitation?.[i] ?? 0 })),
    days: (d?.time || []).map((t, i) => ({ rise: d.sunrise[i] * 1000, set: d.sunset[i] * 1000, max: Math.round(d.temperature_2m_max[i]), min: Math.round(d.temperature_2m_min[i]) })),
    air: airOf(air?.current?.pm2_5, air?.current?.pm10),
  };
  cache.set(key, { at: Date.now(), value });
  return value;
}
