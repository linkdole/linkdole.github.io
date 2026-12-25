/* 안부 콕 서버 — 가족 방 하나가 Room 하나. 누가 언제 눌렀는지 기억하고, 앱이 닫힌 휴대폰에도 알림을 보낸다 */
import { DurableObject } from 'cloudflare:workers';
import { makeKeys, sendPush } from './push.js';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400' };
const reply = (o, status = 200) => Response.json(o, { status, headers: CORS });
// 알림을 보내도 되는 곳은 애플·구글·모질라·마이크로소프트의 공식 알림 서버뿐
const PUSH_HOST = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const san = n => /(さん|ちゃん|くん|君|様|さま)$/.test(n) ? n : n + 'さん';
const TEXT = {
  ko: { app: '안부 콕', hi: n => `${n}님이 안부를 보냈어요! 삐삐!`, sos: n => `${n}님이 도움을 요청했어요!` },
  ja: { app: 'げんき？', hi: n => `${san(n)}から合図が届きました！ ピピッ！`, sos: n => `${san(n)}が助けを求めています！` }
};
const goodName = n => typeof n === 'string' && n.trim().length > 0 && n.length <= 12;
const goodId = b => /^[\w-]{16,64}$/.test(b?.id || '') && /^[\w-]{32,128}$/.test(b?.token || '');
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');

export default {
  async fetch(req, env) {
    const url = new URL(req.url), room = c => env.ROOM.get(env.ROOM.idFromName(c));
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (url.pathname === '/') return reply({ app: '안부 콕 알림 서버', ok: true });
    if (url.pathname === '/api/key') return reply({ key: (await room('config').keys()).pub });
    const m = url.pathname.match(/^\/api\/(?:(create)|(\d{6})\/(ws|join|send|sub|unsub|rename|open|remove|leave))$/);
    if (!m) return reply({ error: 'not-found' }, 404);
    const [, create, code, act] = m;
    if (act === 'ws') return req.headers.get('Upgrade') === 'websocket' ? room(code).fetch(req) : reply({ error: 'bad' }, 400);
    if (req.method !== 'POST') return reply({ error: 'bad' }, 400);
    if (create || act === 'join') {
      const { success } = await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || 'local' });
      if (!success) return reply({ error: 'many' }, 429);
    }
    const text = await req.text(); let b;
    try { b = text.length < 4000 && JSON.parse(text); } catch {}
    if (!b || !goodId(b)) return reply({ error: 'bad' }, 400);
    if (create) {
      if (!goodName(b.name)) return reply({ error: 'bad' }, 400);
      for (let i = 0; i < 8; i++) {
        const c = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000);
        if (await room(c).create(c, b)) return reply({ code: c });
      }
      return reply({ error: 'busy' }, 503);
    }
    const r = await room(code).act(act, b, env.TEST_PUSH === '1');
    return reply(r, r.status || 200);
  }
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { this.d = await ctx.storage.get('room'); }); // { code, owner, open, members, signals }
  }
  /* 알림 서명 열쇠: 처음 한 번 스스로 만들어 보관한다 (따로 넣을 비밀값이 없다) */
  keys() {
    return this.ctx.blockConcurrencyWhile(async () => {
      let k = await this.ctx.storage.get('keys');
      if (!k) { k = await makeKeys(); await this.ctx.storage.put('keys', k); }
      return k;
    });
  }
  async create(code, b) {
    const token = await hash(b.token);
    if (this.d) return false;
    this.d = { code, owner: b.id, open: true, signals: [], members: { [b.id]: { name: b.name.trim(), role: 'parent', token, last: 0 } } };
    await this.save(); return true;
  }
  async save() { await this.ctx.storage.put('room', this.d); this.cast(); }
  view(id) {
    const d = this.d;
    return JSON.stringify({ code: d.code, open: d.open, mine: d.owner === id, signals: d.signals,
      members: Object.entries(d.members).map(([id, m]) => ({ id, name: m.name, role: m.role, last: m.last, push: !!m.sub })) });
  }
  cast() { for (const ws of this.ctx.getWebSockets()) { const id = ws.deserializeAttachment()?.id; if (!id) continue; try { this.d.members[id] ? ws.send(this.view(id)) : ws.close(4003, 'out'); } catch {} } }

  async act(act, b, test) {
    const no = { error: 'denied', status: 403 }, token = await hash(b.token), d = this.d;
    if (!d) return no;
    const me = d.members[b.id];
    if (me && me.token !== token) return no;
    if (act === 'join') {
      if (!goodName(b.name) || !['parent', 'family'].includes(b.role)) return { error: 'bad', status: 400 };
      if (!me && !d.open && d.owner !== b.id) return no;
      if (!me && Object.keys(d.members).length >= 50) return no;
      d.members[b.id] = { last: 0, ...me, name: b.name.trim(), role: b.role, token };
      await this.save(); return { ok: true };
    }
    if (!me) return no;
    if (act === 'send') {
      if (!['hi', 'sos'].includes(b.type) || !/^[\w-]{8,64}$/.test(b.nonce || '')) return { error: 'bad', status: 400 };
      if (d.signals.some(s => s.id === b.nonce)) return { ok: true };            // 다시 보낸 같은 신호는 한 번만
      const now = Date.now(), at = Number(b.at) || now, ts = at < now && at > now - 864e5 ? at : now; // 끊긴 사이에 눌렀으면 누른 시각
      d.signals = [{ id: b.nonce, by: b.id, name: me.name, type: b.type, ts, order: now }, ...d.signals].slice(0, 30);
      if (b.type === 'hi') me.last = Math.max(me.last, ts);
      await this.save();
      this.ctx.waitUntil(this.pushAll(b.id, me.name, b.type, b.nonce));
      return { ok: true };
    }
    if (act === 'sub') {
      let u; try { u = new URL(b.sub.endpoint); } catch {}
      if (!u || !b.sub.keys?.p256dh || !b.sub.keys?.auth || !(test || (u.protocol === 'https:' && PUSH_HOST.test(u.hostname)))) return { error: 'bad', status: 400 };
      me.sub = { endpoint: u.href, keys: { p256dh: b.sub.keys.p256dh, auth: b.sub.keys.auth } }; me.lang = b.lang === 'ja' ? 'ja' : 'ko';
    } else if (act === 'unsub') delete me.sub;
    else if (act === 'rename') { if (!goodName(b.name)) return { error: 'bad', status: 400 }; me.name = b.name.trim(); }
    else if (act === 'leave') delete d.members[b.id];
    else if (d.owner !== b.id) return no;
    else if (act === 'open') d.open = !!b.open;
    else if (act === 'remove' && b.who !== b.id) delete d.members[b.who];
    await this.save(); return { ok: true };
  }
  async pushAll(from, name, type, tag) {
    const keys = await this.env.ROOM.get(this.env.ROOM.idFromName('config')).keys();
    const to = Object.entries(this.d.members).filter(([id, m]) => id !== from && m.sub);
    const res = await Promise.all(to.map(([, m]) => { const t = TEXT[m.lang] || TEXT.ko; return sendPush(m.sub, { title: t.app, body: t[type](name), type, tag }, keys).catch(e => (console.warn(e.message), false)); }));
    let gone = false; // 알림을 끄거나 앱을 지운 기기는 목록에서 뺀다
    to.forEach(([id, m], i) => { const now = this.d.members[id]; if (res[i] === 'gone' && now?.sub?.endpoint === m.sub.endpoint) { delete now.sub; gone = true; } });
    if (gone) await this.save();
  }

  /* 앱이 열려 있는 동안의 실시간 연결 */
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, msg) {
    let b; try { b = JSON.parse(msg); } catch {}
    const me = this.d?.members[b?.id];
    if (!me || !goodId(b) || me.token !== await hash(b.token)) return ws.close(4003, 'out');
    ws.serializeAttachment({ id: b.id }); ws.send(this.view(b.id));
  }
  webSocketClose(ws) { try { ws.close(); } catch {} }
}
