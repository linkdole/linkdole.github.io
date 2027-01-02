// 화면 미리보기·PNG·SVG가 모두 이 함수가 만든 같은 SVG 한 장을 쓴다.
import { makeQr, makeBudget } from './qr-safety.js'
import { supported, lineOptions, letter, fit } from './lettering.js'

const M = 20 // QR 한 칸의 크기
const QUIET = 4 // 표준 여백 4칸
const RING = 5.6 // 장식 띠 두께(칸)
const TEXT_RATIO = 0.7 // 가려도 되는 최대치: 묶음별 복원 한도의 70%

const icons = {}
// 그림을 SVG 안에 통째로 넣을 수 있게 data URI로 읽는다
export function loadIcon(name) {
  return (icons[name] ??= fetch(`${import.meta.env.BASE_URL}icons/${name}.png`)
    .then((r) => { if (!r.ok) throw new Error(name); return r.blob() })
    .then((b) => new Promise((ok, no) => {
      const f = new FileReader()
      f.onload = () => ok(f.result)
      f.onerror = no
      f.readAsDataURL(new Blob([b], { type: 'image/png' }))
    }))
    .catch((e) => { delete icons[name]; throw e }))
}

export function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const mix = (list, rand) => {
  const a = list.slice()
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
const f1 = (v) => Math.round(v * 10) / 10

function modulesPath(qr, covered, shape) {
  const n = qr.n
  const inFinder = (r, c) => (r < 7 && (c < 7 || c >= n - 7)) || (r >= n - 7 && c < 7)
  const on = (r, c) => qr.dark(r, c) && !inFinder(r, c) && !covered.has(r * n + c)
  let d = ''
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!on(r, c)) continue
    const x = c * M, y = r * M
    if (shape === 'square') d += `M${x} ${y}h${M}v${M}h-${M}z`
    // 카메라가 기준으로 삼는 타이밍·정렬 무늬는 점으로 쪼개지 않는다
    else if (shape === 'dot' && qr.reserved(r, c)) d += `M${x} ${y}h${M}v${M}h-${M}z`
    else if (shape === 'dot') { const R = M * 0.5; d += `M${f1(x + M / 2 - R)} ${y + M / 2}a${R} ${R} 0 1 1 ${2 * R} 0a${R} ${R} 0 1 1 -${2 * R} 0z` }
    else {
      const R = M * 0.45, u = on(r - 1, c), b = on(r + 1, c), l = on(r, c - 1), t = on(r, c + 1)
      const k = [!u && !l, !u && !t, !b && !t, !b && !l].map((v) => (v ? R : 0))
      const arc = (q, dx, dy) => (q ? `a${q} ${q} 0 0 1 ${dx * q} ${dy * q}` : '')
      d += `M${x + k[0]} ${y}H${x + M - k[1]}${arc(k[1], 1, 1)}V${y + M - k[2]}${arc(k[2], -1, 1)}H${x + k[3]}${arc(k[3], -1, -1)}V${y + k[0]}${arc(k[0], 1, -1)}z`
    }
  }
  return d
}

function finder(x, y, ink, shape) {
  const r = shape === 'square' ? 0 : shape === 'dot' ? 1.9 * M : 1.7 * M
  const r2 = shape === 'square' ? 0 : shape === 'dot' ? 1.1 * M : 0.9 * M
  return `<rect x="${x + M / 2}" y="${y + M / 2}" width="${6 * M}" height="${6 * M}" rx="${r}" fill="none" stroke="${ink.ink}" stroke-width="${M}"/><rect x="${x + 2 * M}" y="${y + 2 * M}" width="${3 * M}" height="${3 * M}" rx="${r2}" fill="${ink.accent}"/>`
}

export function buildArt({ text, says, lettering, fonts, theme, ink, emojis, pictures, amount, place, shape, seed }) {
  const notes = []
  const base = makeQr(text)
  const clean = says.trim() && fonts ? supported(says.trim(), fonts) : { text: '', bad: [] }
  if (clean.bad.length) notes.push(`글씨체에 없는 글자(${[...new Set(clean.bad)].join(' ')})는 뺐습니다. 그림은 업종에서 골라 주세요.`)
  const words = clean.text
  const onPanel = { hand: ink.ink, mark: ink.accent, line: ink.ink, extrude: ink.accent, paint: theme.paint, paint2: theme.paint2, pen: ink.ink, swipe: theme.paint }
  const onField = theme.night
    ? { ...onPanel, hand: theme.night, mark: theme.paint, line: theme.line, extrude: theme.line === '#FFFFFF' ? '#C8201C' : theme.line, pen: ink.ink }
    : { ...onPanel, mark: '#FFFFFF', extrude: ink.ink }

  let qr = base, budget = null, inside = null
  let where = words ? place : 'none'

  if (where === 'inside') {
    let best = null
    for (let v = Math.max(base.version, 4); v <= Math.min(40, Math.max(base.version, 4) + 4); v++) {
      const q = v === base.version ? base : makeQr(text, v)
      for (const lines of lineOptions(words)) {
        const art = letter(lines, lettering.kind, fonts, onPanel, seeded(seed ^ 0x51ed))
        const ratio = (art.box[2] - art.box[0]) / (art.box[3] - art.box[1])
        for (let h = 10; h >= 4; h--) {
          const w = Math.ceil(h * ratio + 0.4)
          // 글자 한 줄의 실제 높이가 전체 QR에서 차지하는 비율로 비교
          const score = h / lines.length / q.n
          if (w > q.n - 2 || (best && score <= best.score)) continue
          const spots = []
          for (let r = 1; r + h < q.n; r++) for (let c = 1; c + w < q.n; c++)
            spots.push([r, c, Math.hypot(r + h / 2 - q.n / 2, (c + w / 2 - q.n / 2) * 1.2)])
          spots.sort((a, b) => a[2] - b[2])
          const good = []
          for (const [r, c, dist] of spots) {
            if (good.length && dist > good[0].dist + 3.5) break
            const b = makeBudget(q)
            if (b.take(r, c, h, w, TEXT_RATIO)) good.push({ r, c, dist, b })
          }
          if (good.length) {
            const g = good[Math.floor(seeded(seed ^ 0x77)() * good.length)]
            best = { score, q, art, h, w, ...g }
            break
          }
        }
      }
    }
    if (best) { qr = best.q; budget = best.b; inside = best } else {
      where = 'bottom'
      notes.push('문구가 길어 QR 안에 넣으면 스캔이 어려워, 아래로 옮겼습니다.')
    }
  }
  // 그림이 들어갈 자리를 위해 칸 수를 조금 늘린다
  if (!budget) { if (emojis.length && qr.version < amount.minV) qr = makeQr(text, amount.minV); budget = makeBudget(qr) }

  const n = qr.n
  const panelSize = n + QUIET * 2
  const W = panelSize + RING * 2
  const r0 = seeded(seed)
  const defs = new Map()
  const sticker = (e, cx, cy, size, rot) => {
    if (!defs.has(e)) defs.set(e, `e${defs.size}`)
    const s = f1(size * M), id = defs.get(e)
    return `<g transform="translate(${f1(cx * M)} ${f1(cy * M)}) rotate(${f1(rot)}) scale(${Math.round(s / 2.56) / 100})"><use href="#${id}" xlink:href="#${id}"/></g>`
  }
  let bag = []
  const draw = () => { if (!bag.length) bag = mix(emojis, r0); return bag.pop() }

  // 1) QR 데이터 칸 일부를 이모티콘으로 바꾸기
  const inQr = []
  if (emojis.length) {
    const ratio = Math.max(amount.ratio, inside ? Math.min(TEXT_RATIO, budget.worst() + amount.ratio * 0.3) : 0)
    for (const size of [6, 5, 4, 3]) {
      const spots = []
      for (let r = 0; r + size <= n; r++) for (let c = 0; c + size <= n; c++) spots.push([r, c])
      const cap = size === 6 ? Math.ceil(amount.max / 5) : size === 5 ? Math.ceil(amount.max / 2) : amount.max
      for (const [r, c] of mix(spots, r0)) {
        if (inQr.length >= cap) break
        if (budget.take(r, c, size, size, ratio, 1)) inQr.push([r, c, size])
      }
    }
  }

  // 2) 바깥 글씨 자리
  let textH = 0, textArt = null
  if (where === 'top' || where === 'bottom') {
    const maxW = (W - 3) * M, maxH = n * 0.3 * M
    for (const lines of lineOptions(words)) {
      const art = letter(lines, lettering.kind, fonts, onField, seeded(seed ^ 0x51ed))
      const s = Math.min(maxW / (art.box[2] - art.box[0]), maxH / (art.box[3] - art.box[1]))
      if (!textArt || s > textArt.s * 1.15) textArt = { art, s }
    }
    const a = textArt.art.box
    textH = Math.max(RING, ((a[3] - a[1]) * textArt.s) / M)
  }
  const topH = where === 'top' ? textH + 2 : RING
  const botH = where === 'bottom' ? textH + 2 : RING
  const H = topH + panelSize + botH
  const px = RING, py = topH

  const out = [`<rect width="${f1(W * M)}" height="${f1(H * M)}" fill="${theme.field}"/>`]

  // 3) 주변 장식
  const deco = (cx, cy, i) => {
    const jx = (r0() - 0.5) * 1, jy = (r0() - 0.5) * 1
    const plain = !emojis.length || (amount.id === 'low' ? i % 3 !== 0 : amount.id === 'mid' ? i % 3 === 2 : false)
    if (plain) {
      const s = 0.45 + r0() * 0.4, x = f1((cx + jx) * M), y = f1((cy + jy) * M), c = theme.paint, a = f1(r0() * 90)
      return r0() < 0.5
        ? `<circle cx="${x}" cy="${y}" r="${f1(s * M)}" fill="${c}"/>`
        : `<path d="M-${f1(s * 1.5 * M)} 0H${f1(s * 1.5 * M)}M0 -${f1(s * 1.5 * M)}V${f1(s * 1.5 * M)}" transform="translate(${x} ${y}) rotate(${a})" stroke="${c}" stroke-width="${f1(M * 0.5)}" stroke-linecap="round"/>`
    }
    return sticker(draw(), cx + jx * 0.5, cy + jy * 0.5, 4.5 + r0() * 0.8, (r0() - 0.5) * 44)
  }
  let k = Math.floor(r0() * 3)
  const sideTop = where === 'top' ? py + 1.5 : RING / 2
  const sideBot = where === 'bottom' ? py + panelSize - 1.5 : H - RING / 2
  const count = Math.max(3, Math.round((sideBot - sideTop) / 6))
  for (let i = 0; i <= count; i++) {
    const y = sideTop + ((sideBot - sideTop) * i) / count
    out.push(deco(RING / 2, y, k++), deco(W - RING / 2, y, k++))
  }
  const cols = Math.round((W - RING) / 6)
  for (let i = 1; i < cols; i++) {
    const x = RING / 2 + ((W - RING) * i) / cols
    if (where !== 'top') out.push(deco(x, RING / 2, k++))
    if (where !== 'bottom') out.push(deco(x, H - RING / 2, k++))
  }
  if (textArt) {
    const y = where === 'top' ? 1 : py + panelSize + 1
    const t = fit(textArt.art, 1.5 * M, y * M, (W - 3) * M, textH * M)
    const side = (W * M - t.w) / 2 / M
    if (side > 5.5) out.push(deco(side / 2 + 0.3, y + textH / 2, 0), deco(W - side / 2 - 0.3, y + textH / 2, 0))
    out.push(t.svg)
  }

  // 4) QR 판 + 여백 4칸
  out.push(`<rect x="${f1(px * M)}" y="${f1(py * M)}" width="${panelSize * M}" height="${panelSize * M}" rx="${M * 2.2}" fill="${theme.panel}"/>`)
  const qx = px + QUIET, qy = py + QUIET
  out.push(`<g transform="translate(${f1(qx * M)} ${f1(qy * M)})"><path fill="${ink.ink}" d="${modulesPath(qr, budget.covered, shape)}"/>${finder(0, 0, ink, shape)}${finder((n - 7) * M, 0, ink, shape)}${finder(0, (n - 7) * M, ink, shape)}${
    inside ? fit(inside.art, (inside.c + 0.2) * M, (inside.r + 0.2) * M, (inside.w - 0.4) * M, (inside.h - 0.4) * M).svg : ''}${
    inQr.map(([r, c, s]) => sticker(draw(), c + s / 2, r + s / 2, s, (r0() - 0.5) * 30)).join('')}</g>`)

  const defsSvg = [...defs].map(([e, id]) => `<image id="${id}" x="-128" y="-128" width="256" height="256" href="${pictures[e]}" xlink:href="${pictures[e]}"/>`).join('')
  const body = `<defs>${defsSvg}</defs>${out.join('')}`
  const w = f1(W * M), h = f1(H * M)
  const wrap = (size) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" ${size}>${body}</svg>`
  return {
    preview: wrap(`width="${w}" height="${h}"`),
    print: `<?xml version="1.0" encoding="UTF-8"?>\n${wrap(`width="100mm" height="${f1((100 * h) / w)}mm"`)}`,
    sized: (pxW) => wrap(`width="${pxW}" height="${Math.round((pxW * h) / w)}"`),
    ratio: h / w, notes, modules: n,
    load: budget.worst(), // 묶음별 복원 한도 대비 가장 많이 쓴 비율
    minCm: Math.max(2, Math.ceil((W * 0.4) / 10 * 2) / 2), // 한 칸 0.4mm 기준 최소 인쇄 폭
  }
}
