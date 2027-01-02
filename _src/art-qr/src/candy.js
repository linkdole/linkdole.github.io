// 사탕 점 + 큰 스티커 + 크레용 낙서 스타일. 흰 바탕 한 장으로 나온다.
import { makeQr } from './qr-safety.js'
import { supported, lineOptions, letter, fit } from './lettering.js'
import { seeded } from './art.js'

const M = 20
const MARGIN = 6.8 // QR 둘레 흰 여백. 안쪽 4칸은 비우고 바깥쪽에만 낙서를 둔다
const LIMIT = 0.69 // 가려도 되는 최대치(묶음별 복원 한도 대비)
const f1 = (v) => Math.round(v * 10) / 10
const mix = (a, rand) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

// 스티커 모양(투명도)을 48×48 격자로 읽어 둔다
const masks = {}
export function loadMask(name, uri) {
  return (masks[name] ??= new Promise((ok, no) => {
    const img = new Image()
    img.onload = () => {
      const S = 48, cv = document.createElement('canvas'); cv.width = cv.height = S
      const g = cv.getContext('2d'); g.drawImage(img, 0, 0, S, S)
      const d = g.getImageData(0, 0, S, S).data, m = new Uint8Array(S * S)
      let box = [S, S, 0, 0]
      for (let i = 0; i < m.length; i++) if (d[i * 4 + 3] > 150) {
        m[i] = 1
        const x = i % S, y = (i / S) | 0
        box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x + 1), Math.max(box[3], y + 1)]
      }
      ok({ S, m, box })
    }
    img.onerror = no; img.src = uri
  }))
}

// 스티커가 실제로 덮는 칸. 칸 가운데가 가려질 때만 센다
function cells(mask, cx, cy, size, rot) {
  const a = (-rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), R = size * 0.75, out = []
  for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
    let hit = 0
    for (const dy of [0.25, 0.5, 0.75]) for (const dx of [0.25, 0.5, 0.75]) {
      const px = x + dx - cx, py = y + dy - cy
      const u = Math.floor(((px * c - py * s) / size + 0.5) * mask.S), v = Math.floor(((px * s + py * c) / size + 0.5) * mask.S)
      if (u >= 0 && v >= 0 && u < mask.S && v < mask.S && mask.m[v * mask.S + u]) hit++
    }
    if (hit >= 2) out.push([y, x])
  }
  return out
}

function board(qr) {
  const n = qr.n, used = new Array(qr.blocks).fill(0), hit = new Set(), covered = new Set()
  const middle = (r, c) => r > 8 && c > 8 && !(r >= n - 9 && c >= n - 9)
  return {
    covered, worst: () => Math.max(...used) / qr.fixable,
    take(list, ratio) {
      const fresh = new Set()
      for (const [r, c] of list) {
        if (covered.has(r * n + c)) return false
        if (r < 0 || c < 0 || r >= n || c >= n) continue
        if (qr.reserved(r, c) && !middle(r, c)) return false
        const w = qr.word(r, c)
        if (w >= 0 && !hit.has(w)) fresh.add(w)
      }
      const next = used.slice()
      for (const w of fresh) next[qr.blockOf(w)]++
      if (next.some((u) => u > qr.fixable * ratio)) return false
      next.forEach((u, i) => { used[i] = u })
      fresh.forEach((w) => hit.add(w))
      for (const [r, c] of list) covered.add(r * n + c)
      return true
    },
  }
}

// 크레용 낙서. 대략 -10~10 좌표
const DOODLES = [
  ['#F48BA0', 'M0 8C-13 -1 -8 -10 -3 -8C-1 -7 0 -5 0 -4C1 -7 4 -10 8 -7C12 -3 6 4 0 8M-5 -4L-1 3M-1 -3L2 3M4 -5L4 1'],
  ['#F3A93C', 'M0 -10C1 -3 3 -1 10 0C3 1 1 3 0 10C-1 3 -3 1 -10 0C-3 -1 -1 -3 0 -10Z'],
  ['#F3A93C', 'M-7 9L0 -10L6 9L-10 -3L10 -3L-7 9'],
  ['#F48BA0', 'M0 -2C-5 -10 5 -11 1 -2C9 -7 11 2 2 1C7 9 -3 10 0 2C-7 9 -12 0 -2 0C-10 -5 -4 -10 0 -2M-1 0A1.5 1.5 0 1 0 1 0'],
  ['#7DBB5B', 'M0 10C0 3 0 -2 1 -9M0 4C-7 4 -9 -1 -9 -4C-4 -4 -1 -1 0 4M0 1C6 1 9 -3 9 -7C4 -7 1 -4 0 1'],
  ['#F08A4B', 'M-9 4L-4 1M-5 -7L-1 -2M5 -9L4 -3'],
  ['#B78AE0', 'M-10 3C-7 -6 -3 -6 -3 0C-3 5 2 4 3 -2C4 -6 9 -5 10 1'],
]

export function buildCandy({ text, says, lettering, fonts, ink, emojis, pictures, masks: mk, seed, white = true, doodles = true }) {
  const base = makeQr(text)
  const { text: words, bad } = supported(says.trim(), fonts)
  const kinds = emojis.length
  const v = Math.max(base.version, 5)
  const qr = v === base.version ? base : makeQr(text, v)
  const n = qr.n
  const first = kinds ? seed % kinds : 0
  const others = kinds > 1 ? mix(emojis.filter((_, i) => i !== first), seeded(seed)) : emojis
  const SIZES = [0.54, 0.515, 0.49, 0.465, 0.44, 0.415, 0.39, 0.365, 0.34, 0.31, 0.28]
  const SMALL = [0.235, 0.215, 0.195, 0.175, 0.155]
  let best = null, from = 0
  // 배치를 여러 번 만들어 보고, 동서남북이 다 차면서 그림이 가장 큰 것을 고른다
  for (let t = 0; t < (kinds ? 7 : 1); t++) {
    const rand = seeded(seed * 31 + t * 977), b = board(qr), put = []
    const place = (name, cx, cy, sizes, jit, ratio, turn, tries) => {
      const k = mk[name]
      const w = (k.box[2] - k.box[0]) / k.S, h = (k.box[3] - k.box[1]) / k.S
      const grow = Math.min(1.3, 0.94 / Math.sqrt(w * h)) // 가느다란 그림은 조금 더 크게
      for (let si = 0; si < sizes.length; si++) for (let i = 0; i < tries; i++) {
        const size = sizes[si] * n * grow
        const x = cx + (rand() - 0.5) * jit[0], y = cy + (rand() - 0.5) * jit[1], rot = (rand() - 0.5) * turn
        const hw = (size * w) / 2, hh = (size * h) / 2
        if (x - hw < -6.2 || x + hw > n + 6.2 || y - hh < -5.6 || y + hh > n + 5.4) continue
        if (b.take(cells(k, x, y, size, rot), ratio)) { put.push({ name, x, y, size, rot }); return si + 1 }
      }
      return 0
    }
    let score = 0
    if (kinds) {
      const got = place(emojis[first], n / 2, n / 2, SIZES.slice(from), [3, 3], 0.58, 10, 26)
      const at = from + got - 1
      if (got) score += 4 * SIZES[at] ** 2
      if (t === 0 && got) from = Math.max(0, at - 2)
      const sides = [[n / 2, -1.5, [n * 0.24, 1.8]], [n + 1.5, n * 0.46, [1.8, n * 0.2]], [n * 0.48, n + 1.5, [n * 0.24, 1.8]], [-1.5, n * 0.5, [1.8, n * 0.2]]]
      sides.forEach(([x, y, j], i) => { const name = others[i % others.length]
        // 자리가 없으면 조금 더 바깥으로 빼서라도 네 방향을 채운다
        const g = place(name, x, y, SMALL, j, LIMIT, 24, 16) || place(name, x < 0 ? -3.3 : x > n ? n + 3.3 : x, y < 0 ? -2.9 : y > n ? n + 2.9 : y, [0.18, 0.165, 0.15, 0.135, 0.12, 0.105, 0.09, 0.075], [x < 0 || x > n ? 0.8 : n * 0.3, y < 0 || y > n ? 0.8 : n * 0.25], LIMIT, 20, 14)
        score += g ? 0.5 + SMALL[g - 1] : 0 })
    }
    if (!best || score > best.score) best = { score, b, put }
  }

  const { b, put } = best
  const W = n + MARGIN * 2, r0 = seeded(seed ^ 0x3c3c)
  let art = null, textH = 0
  if (words) {
    const maxW = (W - 12) * M, maxH = n * 0.25 * M
    for (const lines of lineOptions(words)) {
      const a = letter(lines, lettering.kind, fonts, { words: ink.words, hand: ink.words[0], mark: '#F3A93C', line: ink.deep, extrude: ink.deep, pen: ink.deep, swipe: '#FFE873', paint: '#FFF27A', paint2: '#FF8A3D' }, seeded(seed ^ 0x51ed))
      const s = Math.min(maxW / (a.box[2] - a.box[0]), maxH / (a.box[3] - a.box[1]))
      if (!art || s > art.s * 1.25) art = { a, s, h: ((a.box[3] - a.box[1]) * s) / M }
    }
    textH = art.h
  }
  const ox = MARGIN, oy = MARGIN - 0.6
  const H = oy + n + (words ? 5.8 + textH + 1.8 : MARGIN)

  // 사탕 점
  const inFinder = (r, c) => (r < 7 && (c < 7 || c >= n - 7)) || (r >= n - 7 && c < 7)
  let dots = ''
  const mixed = seeded(seed ^ 0xd07)
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
    if (qr.dark(r, c) && !inFinder(r, c) && !b.covered.has(r * n + c)) {
      const q = mixed() < 0.24 ? (mixed() < 0.5 && ink.mix[1] ? 'd2' : 'd1') : 'd0'
      dots += `<use href="#${q}" xlink:href="#${q}" x="${c * M}" y="${r * M}"/>`
    }
  let base2 = ''
  // 카메라가 기준으로 삼는 타이밍·정렬 무늬는 점 아래를 이어 칠해 또렷하게 한다
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
    if (qr.reserved(r, c) && qr.dark(r, c) && !inFinder(r, c) && !b.covered.has(r * n + c)) base2 += `M${c * M} ${r * M}h${M}v${M}h-${M}z`
  // 모서리 무늬는 비율이 생명이라 그림자를 밖으로 내지 않고 안쪽 색 변화로만 입체감을 낸다
  const eye = (x, y) => `<g transform="translate(${x * M} ${y * M})"><rect x="10" y="10" width="120" height="120" rx="33" fill="none" stroke="url(#eye)" stroke-width="20"/><rect x="40" y="40" width="60" height="60" rx="15" fill="url(#eye)"/></g>`

  const order = [...new Set(put.map((p) => p.name))]
  const stick = put.map((p) => `<g transform="translate(${f1(p.x * M)} ${f1(p.y * M)}) rotate(${f1(p.rot)}) scale(${Math.round((p.size * M) / 0.384) / 1000})"><use href="#s${order.indexOf(p.name)}" xlink:href="#s${order.indexOf(p.name)}"/></g>`).join('')

  // 낙서: QR에서 4칸 떨어진 바깥쪽과 문구 양옆에만
  const pool = mix(DOODLES, r0)
  let di = 0
  const doodle = (x, y, s) => { if (!doodles) return '';  const [col, d] = pool[di++ % pool.length]; return `<path d="${d}" transform="translate(${f1(x * M)} ${f1(y * M)}) rotate(${f1((r0() - 0.5) * 40)}) scale(${f1(s * M) / 20})" fill="none" stroke="${col}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>` }
  let deco = ''
  for (const y of [0.27, 0.42, 0.6, 0.78, 0.95]) for (const side of [1, -1]) {
    const dx = side > 0 ? 1.5 : W - 1.5, dy = oy + n * (y + (r0() - 0.5) * 0.08)
    if (!put.some((p) => Math.abs(p.x + ox - dx) < p.size / 2 + 1 && Math.abs(p.y + oy - dy) < p.size / 2 + 1)) deco += doodle(dx, dy, 2 + r0() * 0.3)
  }
  let label = ''
  if (art) {
    const y = oy + n + 5.8
    const t = fit(art.a, 6 * M, y * M, (W - 12) * M, textH * M)
    label = t.svg
    const gap = (W - t.w / M) / 2
    for (const side of [0, 1]) for (const [q, dy, s] of [[0.36, -0.12, 2.9], [0.72, 0.28, 2]]) {
      const x = gap * q
      deco += doodle(side ? W - x : x, y + textH * (0.5 + dy), Math.min(s, gap * 0.42))
    }
  }

  const grain = Array.from({ length: 46 }, () => `<circle cx="${f1(r0() * 40)}" cy="${f1(r0() * 40)}" r="${f1(0.4 + r0() * 0.9)}"/>`).join('')
  const defs = `<linearGradient id="eye" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="90" y2="140"><stop offset="0" stop-color="${ink.light}"/><stop offset=".3" stop-color="${ink.ink}"/><stop offset=".7" stop-color="${ink.ink}"/><stop offset="1" stop-color="${ink.deep}"/></linearGradient>${[[ink.light, ink.ink, ink.deep], ...(ink.mix.length ? ink.mix : [[ink.light, ink.ink, ink.deep]])].map(([l, m, k], i) => `<radialGradient id="g${i}" cx=".36" cy=".32" r=".72"><stop offset="0" stop-color="${l}"/><stop offset=".3" stop-color="${m}"/><stop offset="1" stop-color="${k}"/></radialGradient><circle id="d${i}" cx="10" cy="10" r="10" fill="url(#g${i})"/>`).join('')}<pattern id="grain" width="40" height="40" patternUnits="userSpaceOnUse"><g fill="#fff" opacity=".75">${grain}</g></pattern>${order.map((e, i) => `<image id="s${i}" x="-192" y="-192" width="384" height="384" href="${pictures[e]}" xlink:href="${pictures[e]}"/>`).join('')}`
  const w = f1(W * M), h = f1(H * M)
  const body = `<defs>${defs}</defs><rect width="${w}" height="${h}" fill="${white ? '#FFFFFF' : ink.card}"/><rect x="5" y="5" width="${f1(w - 10)}" height="${f1(h - 10)}" rx="44" fill="none" stroke="#fff" stroke-width="7" opacity=".55"/>${deco}<g transform="translate(${f1(ox * M)} ${f1(oy * M)})"><path d="${base2}" fill="${ink.ink}"/>${dots}${eye(0, 0)}${eye(n - 7, 0)}${eye(0, n - 7)}${stick}</g>${label}`
  const wrap = (size, inner = body) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" ${size}>${inner}</svg>`
  return { preview: wrap(`width="${w}" height="${h}"`), print: wrap(`width="100mm" height="${f1((100 * h) / w)}mm"`), pieces: { bare: (px) => wrap(`width="${px}" height="${Math.round((px * h) / w)}"`, body.replace(stick, '')), put, scale: M, ox, oy, width: w },
    sized: (px) => wrap(`width="${px}" height="${Math.round((px * h) / w)}"`), ratio: h / w, notes: bad.length ? [`글씨체에 없는 글자(${[...new Set(bad)].join(' ')})는 뺐습니다.`] : [], modules: n, minCm: Math.max(2.5, Math.ceil(W * 0.05 * 2) / 2), load: b.worst(), stickers: put.length }
}
