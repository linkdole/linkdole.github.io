import { MAP_ICONS } from './mapIcons.data.js';
import { MODELS } from './services/models.js';

const SCALE = 3;
const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w * SCALE; c.height = h * SCALE;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(SCALE, SCALE);
  return g;
};
const pixels = (g) => g.getImageData(0, 0, g.canvas.width, g.canvas.height);

/** 흰 테두리를 두른 색 동그라미 안에 흰 그림 */
function pin({ color, node }, square) {
  const g = canvas(24, 24);
  const back = (r) => { g.beginPath(); if (square) g.roundRect(12 - r, 12 - r, r * 2, r * 2, r * 0.36); else g.arc(12, 12, r, 0, 7); g.fill(); };
  g.fillStyle = '#fff'; back(square ? 11 : 11.6);
  g.fillStyle = square ? '#1553a4' : color; back(square ? 9.7 : 10.2);
  g.translate(5.6, 5.6); g.scale(12.8 / 24, 12.8 / 24);
  g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [tag, a] of node) {
    const p = tag === 'path' ? new Path2D(a.d) : new Path2D();
    const n = (k) => Number(a[k] || 0);
    if (tag === 'circle') p.arc(n('cx'), n('cy'), n('r'), 0, 7);
    if (tag === 'rect') p.roundRect(n('x'), n('y'), n('width'), n('height'), n('rx'));
    if (tag === 'line') { p.moveTo(n('x1'), n('y1')); p.lineTo(n('x2'), n('y2')); }
    if (tag === 'polyline' || tag === 'polygon') a.points.trim().split(/\s+/).forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](...q.split(',').map(Number)));
    g.stroke(p);
  }
  return [pixels(g), { pixelRatio: SCALE }];
}

/** 공공 표지판 모양: 파란 네모에 흰 그림 */
const SQUARE = new Set(['parking', 'bus', 'rail']);
/** 도로 표지판 그림표(public/signs.webp). 차례는 SignArt 의 SHEET. 숫자가 있는 것은 그 위에 적는다 */
const SHEET = ['left', 'right', 'straight', 'uturnok', 'tunnel', 'children', 'oneway', 'toilet', 'height', 'weight'];
let sheet = null;
function sign(id) {
  const [kind, value] = id.slice(5).split('-');
  const at = SHEET.indexOf(kind);
  if (!sheet || at < 0) return null;
  const g = canvas(28, 28);
  g.drawImage(sheet, at * 96, 0, 96, 96, 0, 0, 28, 28);
  if (value) {
    const text = kind === 'height' ? `${value}m` : `${Number(value)}t`;
    g.fillStyle = '#1b1b1f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${kind === 'height' ? 7.6 : 8.6}px "IBM Plex Sans KR", sans-serif`;
    g.fillText(text, 14, 14.4);
  }
  return [pixels(g), { pixelRatio: SCALE }];
}

/** 입체 모형(public/models/models.webp, 한 칸 132px 을 화면 56px 로) */
let models = null;
function model(id) {
  const n = MODELS.indexOf(id.slice(3));
  if (n < 0) return null;
  const c = document.createElement('canvas');
  c.width = 132; c.height = 132;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (models) g.drawImage(models, (n % 8) * 132, Math.floor(n / 8) * 132, 132, 132, 0, 0, 132, 132);
  return [g.getImageData(0, 0, 132, 132), { pixelRatio: 132 / 56 }];
}

/** 도로 번호판. 글자 길이만큼 가운데가 늘어난다: 국도는 파랑, 지방도는 노랑 */
function shield(bg, edge) {
  const g = canvas(20, 16);
  g.fillStyle = edge; g.beginPath(); g.roundRect(0, 0, 20, 16, 4.5); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0.8, 0.8, 18.4, 14.4, 3.8); g.fill();
  g.fillStyle = bg; g.beginPath(); g.roundRect(1.9, 1.9, 16.2, 12.2, 2.8); g.fill();
  const s = SCALE;
  return [pixels(g), { pixelRatio: s, stretchX: [[8 * s, 12 * s]], stretchY: [[7 * s, 9 * s]], content: [4 * s, 2 * s, 16 * s, 14 * s] }];
}

const make = (id) => {
  if (id === 'ref-local') return shield('#F7C93B', '#8A6A12');
  if (id === 'ref-nation') return shield('#2F66B8', '#17396D');
  if (id.startsWith('sign-')) return sign(id);
  if (id.startsWith('m3-')) return model(id);
  const icon = MAP_ICONS[id.slice(4)];
  return id.startsWith('poi-') && icon ? pin(icon, SQUARE.has(id.slice(4))) : null;
};

/** 지도 조각이 오기 전에 그림을 모두 넣어 둔다(늦으면 이름만 나온다). 빠진 것은 찾을 때 그려 준다 */
export function serveIcons(gl) {
  const add = (id) => {
    const made = !gl.hasImage(id) && make(id);
    if (made) gl.addImage(id, ...made);
  };
  gl.on('style.load', () => [...Object.keys(MAP_ICONS).map((k) => `poi-${k}`), 'ref-local', 'ref-nation', ...MODELS.map((m) => `m3-${m}`)].forEach(add));
  const wanted = new Set(['sign-oneway', 'sign-toilet']);
  gl.on('styleimagemissing', ({ id }) => { if (id.startsWith('sign-') && !sheet) wanted.add(id); else add(id); });
  if (!models) {
    const img = new Image();
    // 빈 그림을 먼저 넣어 두고 바꿔 끼운다. 나중에 넣으면 먼저 그려진 자리에는 이름만 남는다
    img.onload = () => { models = img; try { MODELS.forEach((m) => gl.hasImage(`m3-${m}`) && gl.updateImage(`m3-${m}`, model(`m3-${m}`)[0])); } catch { /* 지도가 먼저 닫혔다 */ } };
    img.src = './models/models.webp';
  }
  if (!sheet) {
    const img = new Image();
    img.onload = () => { sheet = img; try { wanted.forEach(add); } catch { /* 지도가 먼저 닫혔다 */ } };
    img.src = './signs.webp';
  }
}
