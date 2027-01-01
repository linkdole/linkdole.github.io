/* 안부 콕 서버 — 가족 방 하나가 Room 하나. 누가 언제 눌렀는지 기억하고, 앱이 닫힌 휴대폰에도 알림을 보낸다 */
import { DurableObject } from 'cloudflare:workers';
import { makeKeys, sendPush } from './push.js';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400' };
const reply = (o, status = 200) => Response.json(o, { status, headers: CORS });
// 알림을 보내도 되는 곳은 애플·구글·모질라·마이크로소프트의 공식 알림 서버뿐
const PUSH_HOST = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const san = n => /(さん|ちゃん|くん|君|様|さま)$/.test(n) ? n : n + 'さん';
// 한국어 호칭: '어머니님이', '첫째 아들님이' 가 되지 않게 가족 호칭에는 님을 붙이지 않고, 받침에 맞춰 이/가를 고른다
const KIN = /(님|어머니|아버지|할머니|할아버지|어머님|아버님|엄마|아빠|아들|딸|막내|며느리|사위|손자|손녀|손주|누나|언니|오빠|형|동생|이모|고모|삼촌|남편|아내)$/;
const nim = n => KIN.test(n) ? n : n + '님';
const josa = (n, a, b) => { const w = nim(n), c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c % 28 ? a : b); };
const TEXT = {
  ko: { app: '안부 콕', hi: n => `${josa(n, '이', '가')} 안부를 보냈어요! 삐삐!`, sos: n => `${josa(n, '이', '가')} 도움을 요청했어요!`, quiet: ns => `오늘 ${ns.join(', ')} 소식이 아직 없어요. 먼저 안부를 보내 보세요.` },
  ja: { app: 'げんき？', hi: n => `${san(n)}から合図が届きました！ ピピッ！`, sos: n => `${san(n)}が助けを求めています！`, quiet: ns => `今日は${ns.map(san).join('、')}の合図がまだ届いていません。先に合図を送ってみてください。` }
};
const goodName = n => typeof n === 'string' && n.trim().length > 0 && n.length <= 12;
const goodId = b => /^[\w-]{16,64}$/.test(b?.id || '') && /^[\w-]{32,128}$/.test(b?.token || '');
const APP = 'https://linkdole.github.io/anbukok/';
const DAY = 864e5, INVITE_DAYS = 7, KEEP_DAYS = 30, IDLE_DAYS = 365; // 초대 링크 7일, 안부 기록 30일, 1년 동안 아무도 안 쓴 방은 스스로 지운다
const secret = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(15)))).replace(/\+/g, '-').replace(/\//g, '_');
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');

export default {
  async fetch(req, env) {
    const url = new URL(req.url), room = c => env.ROOM.get(env.ROOM.idFromName(c));
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (url.pathname === '/') return reply({ app: '안부 콕 알림 서버', ok: true });
    if (url.pathname === '/api/key') return reply({ key: (await room('config').keys()).pub });
    /* 아이폰에서 초대 화면을 홈 화면에 넣으면, 새 아이콘이 초대를 기억한 채 열리게 하는 설정 파일 */
    const w = url.pathname.match(/^\/m\/(ko|ja)\/(\d{6}\.[\w-]{20})\.json$/);
    if (w) {
      const name = TEXT[w[1]].app, icon = (f, s, purpose) => ({ src: APP + 'icons/' + f, sizes: s + 'x' + s, type: 'image/png', purpose });
      return reply({ id: APP, name, short_name: name, lang: w[1], start_url: `${APP}?i=${w[2]}&lang=${w[1]}`, scope: APP, display: 'standalone', background_color: '#F6F2EB', theme_color: '#F6F2EB',
        icons: [icon('icon-192.png', 192, 'any'), icon('icon-512.png', 512, 'any'), icon('maskable-512.png', 512, 'maskable')] });
    }
    const m = url.pathname.match(/^\/api\/(?:(create)|(\d{6})\/(ws|join|send|sub|unsub|rename|open|remove|leave|invite|peek|accept|watch|erase|destroy))$/);
    if (!m) return reply({ error: 'not-found' }, 404);
    const [, create, code, act] = m;
    if (act === 'ws') return req.headers.get('Upgrade') === 'websocket' ? room(code).fetch(req) : reply({ error: 'bad' }, 400);
    if (req.method !== 'POST') return reply({ error: 'bad' }, 400);
    if (create || ['join', 'peek', 'accept'].includes(act)) {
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

// 그 사람이 사는 곳 기준으로 오늘 0시와, 다음에 살펴볼 시각 (tz: 세계 표준시와의 차이, 분)
const dayStart = (tz, now) => Math.floor((now + tz * 6e4) / DAY) * DAY - tz * 6e4;
const nextWatch = (w, now) => { const at = dayStart(w.tz, now) + w.h * 36e5; return at > now ? at : at + DAY; };

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { this.d = await ctx.storage.get('room'); }); // { code, owner, open, members, signals, invites, active }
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
    this.d = { code, owner: b.id, open: true, signals: [], members: { [b.id]: { name: b.name.trim(), role: b.role === 'family' ? 'family' : 'parent', token, last: 0 } } };
    await this.save(); return true;
  }
  async save(quiet = false) {
    const d = this.d, now = Date.now(); if (!d) return;
    if (!quiet) d.active = now;
    d.signals = d.signals.filter(s => s.ts > now - KEEP_DAYS * DAY);
    for (const [k, v] of Object.entries(d.invites || {})) if (v.exp < now) delete d.invites[k];
    await this.ctx.storage.put('room', d);
    await this.ctx.storage.setAlarm(Math.max(now + 1000, Math.min(d.active + IDLE_DAYS * DAY, ...Object.values(d.members).filter(m => m.watch).map(m => m.watch.next))));
    this.cast();
  }
  /* 방을 통째로 지운다 */
  async wipe() {
    this.d = undefined; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll();
    for (const ws of this.ctx.getWebSockets()) try { ws.close(4003, 'out'); } catch {}
  }
  /* 한 사람과 그 사람의 기록을 지운다 */
  drop(id) {
    const d = this.d; delete d.members[id]; d.signals = d.signals.filter(s => s.by !== id);
    for (const [k, v] of Object.entries(d.invites || {})) if (v.member === id) delete d.invites[k];
    if (d.owner === id) d.owner = (Object.entries(d.members).find(([, m]) => m.role === 'family') || Object.entries(d.members)[0])?.[0]; // 방장이 나가면 남은 가족이 이어받는다
  }
  view(id) {
    const d = this.d;
    return JSON.stringify({ code: d.code, open: d.open, mine: d.owner === id, watch: d.members[id].watch?.h ?? null, signals: d.signals.map(({ id, by, name, type, ts, order }) => ({ id, by, name, type, ts, order })),
      members: Object.entries(d.members).map(([id, m]) => ({ id, name: m.name, role: m.role, last: m.last, push: !!m.sub })) });
  }
  cast() { if (!this.d) return; for (const ws of this.ctx.getWebSockets()) { const id = ws.deserializeAttachment()?.id; if (!id) continue; try { this.d.members[id] ? ws.send(this.view(id)) : ws.close(4003, 'out'); } catch {} } }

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
    /* 초대 링크: 누르면 정해 둔 호칭으로 바로 들어온다. 같은 링크를 새 휴대폰에서 누르면 그 자리를 이어받는다 */
    if (act === 'peek' || act === 'accept') {
      const inv = /^[\w-]{20}$/.test(b.i || '') && d.invites?.[await hash(b.i)];
      if (!inv || inv.exp < Date.now()) return { error: 'gone', status: 410 };
      const slot = inv.member && d.members[inv.member], name = slot?.name || inv.name, role = slot?.role || inv.role;
      if (me && inv.member !== b.id) return { error: 'here', status: 409 };          // 이미 이 방에 다른 자리로 들어와 있는 휴대폰
      if (act === 'peek') return { from: d.members[inv.by]?.name || '', self: inv.by === inv.member, name, role, move: !!slot };
      if (!me && !slot && Object.keys(d.members).length >= 50) return no;
      if (!me) {
        const old = inv.member; d.members[b.id] = { last: 0, ...slot, name, role, token }; delete d.members[b.id].sub;
        if (slot) {
          delete d.members[old]; if (d.owner === old) d.owner = b.id;
          d.signals.forEach(s => { if (s.by === old) s.by = b.id; });
          Object.values(d.invites).forEach(v => { if (v.member === old) v.member = b.id; if (v.by === old) v.by = b.id; });
          for (const ws of this.ctx.getWebSockets()) if (ws.deserializeAttachment()?.id === old) try { ws.serializeAttachment(null); ws.close(4004, 'moved'); } catch {}
        }
        inv.member = b.id;
      }
      await this.save(); return { ok: true, name, role };
    }
    if (!me) return no;
    if (act === 'invite') {
      const who = b.who && d.members[b.who];
      if (b.who ? !who || !(b.who === b.id || d.owner === b.id || who.role === 'parent') : !d.open && d.owner !== b.id) return no; // 휴대폰 옮기기는 본인·방장·부모님 자리만
      if (!b.who && (!goodName(b.name) || !['parent', 'family'].includes(b.role))) return { error: 'bad', status: 400 };
      const i = secret(), list = Object.entries(d.invites ||= {});
      if (list.length >= 20) delete d.invites[list.sort((x, y) => x[1].exp - y[1].exp)[0][0]];
      d.invites[await hash(i)] = { by: b.id, exp: Date.now() + INVITE_DAYS * DAY, ...(b.who ? { member: b.who } : { name: b.name.trim(), role: b.role }) };
      await this.save(); return { i: d.code + '.' + i };
    }
    if (act === 'destroy') { if (d.owner !== b.id) return no; await this.wipe(); return { ok: true }; }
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
    } else if (act === 'watch') { // 이 시각까지 부모님 소식이 없으면 알려 달라 (h 가 null 이면 끄기)
      if (b.h === null) delete me.watch;
      else if (Number.isInteger(b.h) && b.h >= 0 && b.h < 24 && Number.isInteger(b.tz) && Math.abs(b.tz) <= 840) { me.watch = { h: b.h, tz: b.tz }; me.watch.next = nextWatch(me.watch, Date.now()); }
      else return { error: 'bad', status: 400 };
    } else if (act === 'erase') { d.signals = d.signals.filter(s => s.by !== b.id); me.last = 0; }
    else if (act === 'unsub') delete me.sub;
    else if (act === 'rename') { if (!goodName(b.name)) return { error: 'bad', status: 400 }; me.name = b.name.trim(); }
    else if (act === 'leave') { this.drop(b.id); if (!Object.keys(d.members).length) { await this.wipe(); return { ok: true }; } }
    else if (d.owner !== b.id) return no;
    else if (act === 'open') d.open = !!b.open;
    else if (act === 'remove' && b.who !== b.id && d.members[b.who]) this.drop(b.who);
    await this.save(); return { ok: true };
  }
  /* 정해 둔 시각이 되면 깨어나 부모님 소식을 살핀다 */
  async alarm() {
    const d = this.d, now = Date.now(); if (!d) return;
    if ((d.active || now) + IDLE_DAYS * DAY <= now) return this.wipe();
    const jobs = [];
    for (const [id, m] of Object.entries(d.members)) {
      const w = m.watch; if (!w || w.next > now) continue;
      const late = now - w.next > 36e5; w.next = nextWatch(w, now);
      const from = dayStart(w.tz, now), seen = new Map(); // 같은 호칭은 한 분으로 본다
      for (const [pid, p] of Object.entries(d.members)) if (p.role === 'parent' && pid !== id) seen.set(p.name, Math.max(p.last || 0, seen.get(p.name) || 0));
      const miss = [...seen].filter(([, ts]) => ts < from).map(([n]) => n);
      if (miss.length && m.sub && !late) jobs.push(this.push([[id, m]], T => T.quiet(miss), 'quiet', 'quiet'));
    }
    await this.save(true);
    await Promise.all(jobs);
  }
  pushAll(from, name, type, tag) { return this.push(Object.entries(this.d.members).filter(([id, m]) => id !== from && m.sub), T => T[type](name), type, tag); }
  async push(to, text, type, tag) {
    const keys = await this.env.ROOM.get(this.env.ROOM.idFromName('config')).keys();
    const subs = to.map(([, m]) => m.sub);
    const res = await Promise.all(to.map(([, m]) => { const t = TEXT[m.lang] || TEXT.ko; return sendPush(m.sub, { title: t.app, body: text(t), type, tag }, keys).catch(e => (console.warn(e.message), false)); }));
    let gone = false; // 알림을 끄거나 앱을 지운 기기는 목록에서 뺀다
    to.forEach(([id], i) => { const now = this.d?.members[id]; if (res[i] === 'gone' && now?.sub?.endpoint === subs[i].endpoint) { delete now.sub; gone = true; } });
    if (gone) await this.save(true);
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
