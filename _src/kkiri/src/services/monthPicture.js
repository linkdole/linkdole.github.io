import { emojiSrc } from '../emoji.js';
import { landIn } from '../native/regions.js';

const W = 1080;
const H = 1440;
const [DEEP, CREAM, INK, ACCENT, GOLD, MUTED] = ['#4d385b', '#fbf5ea', '#2b2130', '#f0954b', '#ffd65c', '#75697a'];
const BIG = "'Black Han Sans'";
const TEXT = "'IBM Plex Sans KR'";
const load = (src) => new Promise((ok) => { if (!src) { ok(null); return; } const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
export const hours = (min) => (min < 60 ? `${min}분` : `${Math.round(min / 60)}시간`);

/** 한 달 그림 한 장. 받은 사람이 앱이 없어도 읽을 수 있게 글자까지 모두 그림에 넣는다 */
export async function drawMonth({ year, month, name, members, facts, mons }) {
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = canvas.getContext('2d');
  const words = `${name}${members.map((m) => m.nickname).join('')}${facts.spots.map((s) => s.name).join('')}우리가족의년월일함께간곳집밖에서보낸시간나들이한날몬스터왕많이다닌사람마리번분아직없어요끼리0123456789.,km`;
  await Promise.all([document.fonts?.load(`60px ${BIG}`, words), document.fonts?.load(`700 30px ${TEXT}`, words), document.fonts?.load(`500 30px ${TEXT}`, words)]).catch(() => {});
  const [faces, king, logo] = await Promise.all([Promise.all(members.map((m) => load(m.photo || emojiSrc(m.emoji)))), load('./rank/monster.webp'), load('./logo.webp')]);

  const font = (px, big) => { c.font = big ? `400 ${px}px ${BIG}, sans-serif` : `700 ${px}px ${TEXT}, sans-serif`; };
  const text = (s, x, y, { px = 30, big, color = INK, align = 'left', most } = {}) => {
    font(px, big); c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic';
    let t = String(s);
    if (most) while (t.length > 1 && c.measureText(t).width > most) t = `${t.replace(/…$/, '').slice(0, -1)}…`;
    c.fillText(t, x, y);
    return c.measureText(t).width;
  };
  const box = (x, y, w, h, r, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const face = (i, x, y, size) => {
    c.save(); c.beginPath(); c.arc(x + size / 2, y + size / 2, size / 2, 0, 7); c.fillStyle = '#fff'; c.fill(); c.clip();
    const img = faces[i];
    if (img) {
      if (members[i].photo) { const k = Math.max(size / img.width, size / img.height); c.drawImage(img, x + (size - img.width * k) / 2, y + (size - img.height * k) / 2, img.width * k, img.height * k); } else c.drawImage(img, x + size * 0.18, y + size * 0.18, size * 0.64, size * 0.64);
    } else text(members[i].nickname.slice(0, 1), x + size / 2, y + size * 0.66, { px: size * 0.46, align: 'center' });
    c.restore();
    c.lineWidth = Math.max(4, size / 15); c.strokeStyle = members[i].color; c.beginPath(); c.arc(x + size / 2, y + size / 2, size / 2, 0, 7); c.stroke();
  };

  c.fillStyle = DEEP; c.fillRect(0, 0, W, H);
  text(name === '우리 가족' ? `${year}년` : `${year}년  ${name}`, 60, 88, { px: 34, color: '#f9dfc4', most: 700 });
  text(`우리 가족의 ${month}월`, 56, 196, { px: 98, big: true, color: '#fff' });
  const few = members.slice(0, 6);
  few.forEach((_, i) => face(i, W - 56 - 72 - (few.length - 1 - i) * 52, 32, 72));

  // 다닌 길: 땅 모양만 깔고 길·동네 이름은 적지 않는다
  const map = { x: 48, y: 244, w: W - 96, h: 520 };
  box(map.x, map.y, map.w, map.h, 36, CREAM);
  const pts = Object.values(facts.lines).flat(2);
  const cut = (list, q) => list.sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))];
  if (pts.length > 1) {
    const spots = facts.spots.slice(0, 3);
    const [s, n] = [cut(pts.map((p) => p[0]), 0.02), cut(pts.map((p) => p[0]), 0.98)];
    const [w, e] = [cut(pts.map((p) => p[1]), 0.02), cut(pts.map((p) => p[1]), 0.98)];
    const [south, north] = [Math.min(s, ...spots.map((p) => p.lat)), Math.max(n, ...spots.map((p) => p.lat))];
    const [west, east] = [Math.min(w, ...spots.map((p) => p.lng)), Math.max(e, ...spots.map((p) => p.lng))];
    const squash = Math.cos((((south + north) / 2) * Math.PI) / 180);
    const k = Math.min((map.w - 150) / Math.max(0.004, (east - west) * squash), (map.h - 150) / Math.max(0.004, north - south));
    const at = ([lat, lng]) => [map.x + map.w / 2 + (lng - (west + east) / 2) * squash * k, map.y + map.h / 2 - (lat - (south + north) / 2) * k];
    c.save(); c.beginPath(); c.roundRect(map.x, map.y, map.w, map.h, 36); c.clip();
    // 바다는 옅은 보라, 땅은 크림색
    const [halfW, halfH] = [map.w / 2 / k / squash, map.h / 2 / k];
    const [midLat, midLng] = [(south + north) / 2, (west + east) / 2];
    const land = landIn([midLng - halfW, midLat - halfH, midLng + halfW, midLat + halfH]);
    if (land.length) {
      c.fillStyle = '#ddd2e4'; c.fillRect(map.x, map.y, map.w, map.h);
      c.lineJoin = 'round'; c.fillStyle = CREAM; c.strokeStyle = CREAM; c.lineWidth = 3;
      land.forEach((ring) => { c.beginPath(); for (let i = 0; i < ring.length; i += 2) { const [x, y] = at([ring[i + 1], ring[i]]); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); c.fill(); c.stroke(); });
    }
    c.lineJoin = 'round'; c.lineCap = 'round';
    members.forEach((m, i) => (facts.lines[m.id] || []).forEach((line) => {
      c.beginPath(); line.forEach((p, j) => { const [x, y] = at(p); if (j) c.lineTo(x + i * 3, y + i * 3); else c.moveTo(x + i * 3, y + i * 3); });
      c.globalAlpha = 0.75; c.lineWidth = 6; c.strokeStyle = m.color; c.stroke(); c.globalAlpha = 1;
    }));
    spots.map((p, i) => ({ i, at: at([p.lat, p.lng]) })).reverse().forEach(({ i, at: [x, y] }) => {
      c.beginPath(); c.arc(x, y, 30, 0, 7); c.fillStyle = INK; c.fill(); c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke();
      text(i + 1, x, y + 13, { px: 36, big: true, color: GOLD, align: 'center' });
    });
    c.restore();
  } else text('다닌 길이 아직 없어요', W / 2, map.y + map.h / 2, { px: 40, color: MUTED, align: 'center' });

  // 숫자 셋
  const total = members.reduce((n, m) => n + (mons[m.id]?.n || 0), 0);
  [[facts.days, '일', '함께 나들이한 날'], facts.minutes < 60 ? [facts.minutes, '분', '집 밖에서 함께'] : [Math.round(facts.minutes / 60), '시간', '집 밖에서 함께'], [total, '마리', '함께 모은 몬스터']].forEach(([v, unit, label], i) => {
    const x = 48 + i * 334;
    const wide = text(v, x + 12, 880, { px: 96, big: true, color: GOLD });
    text(unit, x + 20 + wide, 878, { px: 36, color: '#fff' });
    text(label, x + 14, 926, { px: 30, color: '#e6dbea' });
  });

  // 함께 간 곳
  box(48, 966, 560, 392, 36, '#fff');
  text('함께 간 곳', 84, 1028, { px: 36 });
  const top = facts.spots.slice(0, 3);
  top.forEach((s, i) => {
    const y = 1066 + i * 92;
    c.beginPath(); c.arc(112, y + 34, 27, 0, 7); c.fillStyle = INK; c.fill();
    text(i + 1, 112, y + 46, { px: 33, big: true, color: GOLD, align: 'center' });
    text(s.name, 156, y + 30, { px: 34, most: 420 });
    text(`${s.days > 1 ? `${s.days}번, ` : ''}${hours(s.min)}`, 156, y + 68, { px: 27, color: MUTED });
  });
  if (!top.length) { text('이번 달에는 아직 없어요', 84, 1130, { px: 32, color: MUTED }); text('가까운 데라도 같이 나가 볼까요', 84, 1178, { px: 32, color: MUTED }); }

  // 으뜸 둘
  const best = (f) => members.map((m, i) => ({ i, m, v: f(m) || 0 })).sort((a, b) => b.v - a.v)[0];
  [['몬스터 왕', best((m) => mons[m.id]?.n), (v) => `${v}마리`, king], ['많이 다닌 사람', best((m) => facts.km[m.id]), (v) => `${Math.round(v).toLocaleString()}km`, null]].forEach(([title, b, say, art], i) => {
    const y = 966 + i * 202;
    box(632, y, 400, 190, 36, i ? '#f9dfc4' : ACCENT);
    text(title, 664, y + 50, { px: 30 });
    if (b?.v) {
      face(b.i, 664, y + 70, 92);
      text(b.m.nickname, 778, y + 112, { px: 36, most: art ? 150 : 230 });
      text(say(b.v), 778, y + 158, { px: 40, big: true });
      if (art) c.drawImage(art, 938, y + 14, 82, (82 * art.height) / art.width);
    } else text('아직 없어요', 664, y + 116, { px: 34, color: INK });
  });
  if (logo) { const h = 40; c.drawImage(logo, W - 60 - (h * logo.width) / logo.height, 1378, (h * logo.width) / logo.height, h); }
  text('끼리', 60, 1412, { px: 34, big: true, color: '#fff' });
  return canvas;
}
