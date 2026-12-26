/** 나침반: 휴대폰 위쪽(세워 들면 뒷면)이 향하는 방향을 북쪽 기준 0~360도로 알려 준다 */
const rad = Math.PI / 180;
const wrap = (d) => ((d % 360) + 360) % 360;
/** a 에서 b 로 가는 가장 짧은 각도 (-180 ~ 180) */
export const turn = (a, b) => wrap(b - a + 180) - 180;

/** 안드로이드의 기울기 세 값 → 방향. 눕혀 들어도 세워 들어도 튀지 않게 위쪽과 뒷면 방향을 더해 쓴다 */
export function headingFrom(alpha, beta, gamma) {
  const [z, x, y] = [alpha * rad, beta * rad, gamma * rad];
  const { sin, cos } = Math;
  const east = -sin(z) * cos(x) - cos(z) * sin(y) - sin(z) * sin(x) * cos(y);
  const north = cos(z) * cos(x) - sin(z) * sin(y) + cos(z) * sin(x) * cos(y);
  return wrap(Math.atan2(east, north) / rad);
}

/** 나침반 바늘(자북)과 지도 북쪽(진북)의 차이. 한국은 바늘이 서쪽으로 7~9도 치우친다 */
export const declination = (at) => (at && at.lat > 32.5 && at.lat < 39 && at.lng > 124 && at.lng < 132 ? -(7.6 + (at.lat - 33.4) * 0.3) : 0);

/** 사용자가 단추를 누른 바로 그때 불러야 아이폰이 허락한다. 돌려주는 값: 'ok' | 'denied' | 'none' */
export async function startCompass(onHeading, at) {
  const Ev = window.DeviceOrientationEvent;
  if (!Ev) return { state: 'none', stop() {} };
  // 거절됐다고 답해도 값이 오는 폰이 있어, 끝까지 값이 안 올 때만 거절로 본다
  const denied = Ev.requestPermission ? (await Ev.requestPermission().catch(() => 'denied')) !== 'granted' : false;
  const name = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  let got;
  const first = new Promise((ok) => { got = ok; });
  const listen = (e) => {
    let h = null;
    if (Number.isFinite(e.webkitCompassHeading)) h = e.webkitCompassHeading >= 0 ? e.webkitCompassHeading : null;
    else if (e.absolute && e.alpha != null) h = headingFrom(e.alpha, e.beta || 0, e.gamma || 0);
    if (h == null) return;
    got(true);
    onHeading(wrap(h + (window.screen.orientation?.angle || 0) + declination(at)));
  };
  window.addEventListener(name, listen);
  const stop = () => window.removeEventListener(name, listen);
  const ok = await Promise.race([first, new Promise((r) => { setTimeout(() => r(false), 2000); })]);
  if (!ok) stop();
  return { state: ok ? 'ok' : denied ? 'denied' : 'none', stop };
}
