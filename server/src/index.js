import { DurableObject } from 'cloudflare:workers';
import { gone, makeJwt, sendPush } from './apns.js';
import { fieldsOf, lineFor, payload } from './message.js';
import { invitePage } from './invite.js';
import { SETUP } from './setup.js';

const DAY = 86400_000;
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-max-age': '86400' };
const json = (data, status = 200) => Response.json(data, { status, headers: CORS });
const isId = (s, max = 128) => typeof s === 'string' && s.length <= max && /^[\w-]+$/.test(s);

/** 그룹 하나의 아이폰 목록 */
export class Room extends DurableObject {
  async put(token, device) {
    await this.ctx.storage.put(`d:${token}`, { ...device, at: Date.now() });
  }
  async drop(tokens) {
    if (tokens.length) await this.ctx.storage.delete(tokens.map((t) => `d:${t}`));
  }
  /** 이 기록을 처음 보내는 것이면 받을 폰 목록, 이미 보낸 것이면 null */
  async claim(eventId, members) {
    const now = Date.now();
    if (await this.ctx.storage.get(`s:${eventId}`)) return null;
    await this.ctx.storage.put(`s:${eventId}`, now);
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(now + 3600_000);
    const out = [];
    const old = [];
    for (const [k, d] of await this.ctx.storage.list({ prefix: 'd:' })) {
      if (!members.includes(d.uid) || now - d.at > 60 * DAY) old.push(k);
      else out.push({ token: k.slice(2), ...d });
    }
    if (old.length) await this.ctx.storage.delete(old);
    return out;
  }
  async alarm() {
    const old = [...(await this.ctx.storage.list({ prefix: 's:' }))].filter(([, at]) => Date.now() - at > 3600_000).map(([k]) => k);
    for (let i = 0; i < old.length; i += 100) await this.ctx.storage.delete(old.slice(i, i + 100));
    if ((await this.ctx.storage.list({ prefix: 's:', limit: 1 })).size) await this.ctx.storage.setAlarm(Date.now() + 3600_000);
  }
}

/** 애플 알림 열쇠 보관함. 밖으로는 출입증(JWT)만 나가고 열쇠는 나가지 않는다 */
export class Keys extends DurableObject {
  async save(pem, kid) {
    await this.ctx.storage.put('key', { pem, kid, at: Date.now() });
    await this.ctx.storage.delete('jwt');
  }
  /** 마지막 시험 알림에 애플이 한 답(누구의 폰인지는 적지 않는다) */
  async note(v) { await this.ctx.storage.put('test', { ...v, at: Date.now() }); }
  async last() { return (await this.ctx.storage.get('test')) || null; }
  async jwt() {
    const key = await this.ctx.storage.get('key');
    if (!key) return null;
    const had = await this.ctx.storage.get('jwt');
    if (had && Date.now() - had.at < 45 * 60_000) return had.jwt;
    const jwt = await makeJwt(key.pem, key.kid, this.env.APPLE_TEAM);
    await this.ctx.storage.put('jwt', { jwt, at: Date.now() });
    return jwt;
  }
}

const keys = (env) => env.KEYS.get(env.KEYS.idFromName('apple'));
const room = (env, gid) => env.ROOM.get(env.ROOM.idFromName(gid));

/** 부른 사람의 로그인으로 Firestore 를 읽는다. 가족이 아니면 Firebase 가 거절하고, 가짜 로그인이면 401 이 온다 */
function reader(req, env) {
  const auth = req.headers.get('authorization') || '';
  let uid = '';
  try { uid = JSON.parse(atob(auth.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub; } catch { /* 아래에서 거절된다 */ }
  return {
    uid: isId(uid) ? uid : '',
    async get(path) {
      const res = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT}/databases/(default)/documents/${path}`, { headers: { authorization: auth } });
      return res.ok ? res.json() : null;
    },
  };
}

async function register(req, env) {
  const { token, rooms } = await req.json();
  const me = reader(req, env);
  if (!me.uid || !/^[0-9a-f]{64,200}$/i.test(token) || !Array.isArray(rooms)) return json({ error: 'bad request' }, 400);
  let count = 0;
  for (const r of rooms.slice(0, 20)) {
    if (!isId(r.gid)) continue;
    if (!(await me.get(`groups/${r.gid}/members/${me.uid}`))) continue;
    const alerts = JSON.stringify(r.alerts || {});
    if (alerts.length > 60_000) continue;
    await room(env, r.gid).put(token.toLowerCase(), { uid: me.uid, name: String(r.name || '끼리').slice(0, 20), alerts: JSON.parse(alerts) });
    count += 1;
  }
  return json({ rooms: count, ready: Boolean(await keys(env).jwt()) });
}

async function notify(req, env) {
  const { gid, id } = await req.json();
  const me = reader(req, env);
  if (!me.uid || !isId(gid) || !isId(id, 400)) return json({ error: 'bad request' }, 400);
  const doc = await me.get(`groups/${gid}/events/${id}`);
  const e = doc && fieldsOf(doc);
  if (!e || e.uid !== me.uid) return json({ error: 'not found' }, 404);
  // 인터넷이 끊겼다 늦게 올라온 지난 일로는 폰을 울리지 않는다
  if (Date.now() - e.at > (e.type === 'sos' ? 60 : 20) * 60_000) return json({ sent: 0, old: true });
  const list = await me.get(`groups/${gid}/members?pageSize=100&mask.fieldPaths=joinedAt`);
  const members = (list?.documents || []).map((d) => d.name.split('/').pop());
  const jwt = await keys(env).jwt();
  if (!jwt) return json({ sent: 0, ready: false });
  const devices = await room(env, gid).claim(id, members);
  if (!devices) return json({ sent: 0, again: true });
  const dead = [];
  const results = await Promise.all(devices.map(async (d) => {
    const line = lineFor(e, d.uid, d.alerts);
    if (!line) return 0;
    let r = await sendPush(jwt, env.APP_ID, d.token, payload(e, line, d.name, gid), { collapse: id, ttl: e.type === 'sos' ? 6 * 3600 : 3600 });
    if (r.status === 0 || r.status >= 500) r = await sendPush(jwt, env.APP_ID, d.token, payload(e, line, d.name, gid), { collapse: id });
    if (gone(r)) dead.push(d.token);
    return r.status === 200 ? 1 : 0;
  }));
  await room(env, gid).drop(dead);
  return json({ sent: results.reduce((a, b) => a + b, 0) });
}

/** 설정의 '시험 알림' : 자기 폰으로만 */
async function test(req, env, ctx) {
  const { token, gid } = await req.json();
  const me = reader(req, env);
  if (!me.uid || !isId(gid) || !/^[0-9a-f]{64,200}$/i.test(token) || !(await me.get(`groups/${gid}/members/${me.uid}`))) return json({ error: 'bad request' }, 400);
  const jwt = await keys(env).jwt();
  if (!jwt) return json({ ok: false, ready: false });
  // 앱 화면이 떠 있는 동안 온 알림은 아이폰이 보여 주지 않는다. 먼저 소리 없는 것으로 주소가 맞는지 보고, 홈으로 나갈 틈을 준 뒤 진짜를 보낸다
  const r = await sendPush(jwt, env.APP_ID, token, { aps: { 'content-available': 1 } }, { silent: true });
  await keys(env).note({ first: r });
  if (r.status === 200) ctx.waitUntil((async () => {
    await new Promise((ok) => { setTimeout(ok, 8000); });
    const s = await sendPush(jwt, env.APP_ID, token, { aps: { alert: { title: '끼리', body: '알림이 잘 옵니다. 앱을 닫아 두어도 이렇게 알려 드립니다.' }, sound: 'default' } });
    await keys(env).note({ first: r, alert: s });
  })());
  return json({ ok: r.status === 200, ready: true, reason: r.reason });
}

/** 열쇠 넣기. 애플이 우리 팀 것으로 인정해야만 저장한다 */
async function setup(req, env) {
  const { pem, kid } = await req.json();
  if (!/^[A-Z0-9]{10}$/.test(kid || '') || typeof pem !== 'string' || pem.length > 1000 || !pem.includes('PRIVATE KEY')) return json({ ok: false, why: 'file' }, 400);
  let jwt;
  try { jwt = await makeJwt(pem, kid, env.APPLE_TEAM); } catch { return json({ ok: false, why: 'file' }, 400); }
  const r = await sendPush(jwt, env.APP_ID, '0'.repeat(64), { aps: { alert: '확인' } });
  if (r.status !== 400) return json({ ok: false, why: r.reason || `status ${r.status}` }, 400);
  await keys(env).save(pem, kid);
  return json({ ok: true, reason: r.reason });
}

export default {
  async fetch(req, env, ctx) {
    const { pathname } = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (!(await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') || 'x' })).success) return json({ error: 'slow down' }, 429);
    try {
      if (req.method === 'POST') {
        if (pathname === '/register') return await register(req, env);
        if (pathname === '/notify') return await notify(req, env);
        if (pathname === '/test') return await test(req, env, ctx);
        if (pathname === '/setup') return await setup(req, env);
      } else {
        const card = pathname.match(/^\/i\/([A-Z2-9]{6})(?:\/([\w-]{0,300}))?$/);
        if (card) return new Response(invitePage(card[1], card[2], req.headers.get('user-agent') || ''), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
        if (pathname === '/setup') return new Response(SETUP, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
        // 열쇠가 들어 있는지, 애플 서버와 말이 통하는지만 알려 준다
        if (pathname === '/health') {
          const r = await sendPush(await keys(env).jwt(), env.APP_ID, '0'.repeat(64), { aps: { alert: '확인' } });
          return json({ key: Boolean(await keys(env).jwt()), apple: r, test: await keys(env).last() });
        }
        if (pathname === '/') return json({ name: '끼리 알림 서버' });
      }
    } catch (e) {
      console.log(e.stack || e);
      return json({ error: 'server' }, 500);
    }
    return json({ error: 'not found' }, 404);
  },
};
