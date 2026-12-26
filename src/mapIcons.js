import { MAP_ICONS } from './mapIcons.data.js';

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
function pin({ color, node }) {
  const g = canvas(24, 24);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(12, 12, 11.6, 0, 7); g.fill();
  g.fillStyle = color; g.beginPath(); g.arc(12, 12, 10.2, 0, 7); g.fill();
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
  const icon = MAP_ICONS[id.slice(4)];
  return id.startsWith('poi-') && icon ? pin(icon) : null;
};

/** 지도 조각이 오기 전에 그림을 모두 넣어 둔다(늦으면 이름만 나온다). 빠진 것은 찾을 때 그려 준다 */
export function serveIcons(gl) {
  const add = (id) => {
    const made = !gl.hasImage(id) && make(id);
    if (made) gl.addImage(id, ...made);
  };
  gl.on('style.load', () => [...Object.keys(MAP_ICONS).map((k) => `poi-${k}`), 'ref-local', 'ref-nation'].forEach(add));
  gl.on('styleimagemissing', ({ id }) => add(id));
}
