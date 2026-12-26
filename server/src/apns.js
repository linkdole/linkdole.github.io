const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const text = (o) => b64(new TextEncoder().encode(JSON.stringify(o)));

/** 애플에 보여 줄 출입증. 1시간까지 쓸 수 있고 20분에 한 번보다 자주 새로 만들면 안 된다 */
export async function makeJwt(pem, kid, team, now = Date.now()) {
  const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g, '').replace(/\s/g, '')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = `${text({ alg: 'ES256', kid })}.${text({ iss: team, iat: Math.floor(now / 1000) })}`;
  return `${head}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(head)))}`;
}

/** 알림 한 통. { status, reason } */
export async function sendPush(jwt, topic, device, body, { collapse, ttl = 3600, silent = false } = {}) {
  try {
    const res = await fetch(`https://api.push.apple.com/3/device/${device}`, {
      method: 'POST',
      headers: {
        ...(jwt && { authorization: `bearer ${jwt}` }),
        'apns-topic': topic, 'apns-push-type': silent ? 'background' : 'alert', 'apns-priority': silent ? '5' : '10', 'apns-expiration': String(Math.floor(Date.now() / 1000) + ttl),
        ...(collapse && { 'apns-collapse-id': collapse.slice(0, 64) }),
      },
      body: JSON.stringify(body),
    });
    const reason = res.ok ? '' : (await res.json().catch(() => ({}))).reason || '';
    return { status: res.status, reason };
  } catch (e) {
    return { status: 0, reason: String(e.message || e) };
  }
}
export const gone = (r) => r.status === 410 || ['BadDeviceToken', 'Unregistered', 'DeviceTokenNotForTopic'].includes(r.reason);
