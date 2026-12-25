/** 지금 있는 동네의 날씨. Open-Meteo(무료, 키 없음)에 1km 남짓으로 뭉갠 좌표만 보낸다 */
const KEEP_MS = 20 * 60_000;
const cache = new Map();

export const weatherKind = (code) => (code === 0 ? 'sun' : code <= 2 ? 'partly' : code === 3 ? 'cloud' : code <= 48 ? 'fog' : code >= 95 ? 'storm' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow' : 'rain');
export const WEATHER_LABEL = { sun: '맑음', partly: '구름 조금', cloud: '흐림', fog: '안개', storm: '천둥번개', snow: '눈', rain: '비' };

export async function getWeather({ lat, lng }) {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const old = cache.get(key);
  if (old && Date.now() - old.at < KEEP_MS) return old.value;
  const [a, b] = key.split(',');
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${a}&longitude=${b}&current=temperature_2m,weather_code`);
  if (!res.ok) throw new Error(`weather ${res.status}`);
  const { current } = await res.json();
  const value = { temp: Math.round(current.temperature_2m), kind: weatherKind(current.weather_code) };
  cache.set(key, { at: Date.now(), value });
  return value;
}
