// 글씨를 글꼴이 아니라 도형(path)으로 바꿔 그린다. 인쇄소에 글꼴이 없어도 그대로 나온다.
import opentype from 'opentype.js'

const cache = {}
export function loadFont(name) {
  return (cache[name] ??= fetch(`${import.meta.env.BASE_URL}fonts/${name}.woff`)
    .then((r) => { if (!r.ok) throw new Error(name); return r.arrayBuffer() })
    .then((b) => opentype.parse(b))
    .catch((e) => { delete cache[name]; throw e }))
}

const f1 = (v) => Math.round(v * 10) / 10
const span = (rand, a, b) => a + rand() * (b - a)

export function supported(text, fonts) {
  const bad = []
  const chars = [...text].filter((ch) => {
    const ok = ch === ' ' || fonts.some((f) => f.charToGlyphIndex(ch) > 0)
    if (!ok && ch !== '\uFE0F' && ch !== '\u200D') bad.push(ch)
    return ok
  })
  return { text: chars.join('').trim(), bad }
}

// 한 줄 / 두 줄 나누기 후보
export function lineOptions(text) {
  const out = [[text]]
  const mid = text.length / 2
  const spaces = [...text].map((c, i) => (c === ' ' ? i : -1)).filter((i) => i > 0)
  if (spaces.length) {
    const s = spaces.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a))
    out.push([text.slice(0, s), text.slice(s + 1)])
  } else if (text.length >= 9) out.push([text.slice(0, Math.ceil(mid)), text.slice(Math.ceil(mid))])
  return out
}

// 1em = 100 좌표계로 글씨 층(layer)들을 만든다
export function letter(lines, kind, fonts, colors, rand) {
  const wobble = { crayon: [2.5, 2], hand: [5, 5], graffiti: [9, 8], marker: [4, 5] }[kind]
  const track = { crayon: 2, hand: 1, graffiti: 3, marker: 4 }[kind]
  const lineGap = { crayon: 98, hand: 92, graffiti: 112, marker: 104 }[kind]
  const tilt = (kind === 'graffiti' ? span(rand, -7, -1) : span(rand, -4, 4) * (kind === 'crayon' ? 0.4 : 1)) * (lines.join('').length > 9 ? 0.55 : 1) * Math.PI / 180
  const T = ([x, y]) => [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt)]
  let box = [1e9, 1e9, -1e9, -1e9]
  const grow = ([x, y]) => { box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)] }
  const shapes = []
  const lows = []
  const wordOf = []
  let word = 0

  const rows = lines.map((line) => {
    let x = 0
    const glyphs = [...line].map((ch) => {
      if (ch === ' ') { x += 32; return null }
      const font = fonts.find((f) => f.charToGlyphIndex(ch) > 0)
      const g = font.charToGlyph(ch)
      const at = x
      const adv = (g.advanceWidth / font.unitsPerEm) * 100
      x += adv + track
      return { g, font, at, adv }
    })
    return { glyphs, width: x - track }
  })
  const widest = Math.max(...rows.map((r) => r.width))

  rows.forEach((row, li) => {
    if (li) word++
    const ox = (widest - row.width) / 2
    for (const it of row.glyphs) {
      if (!it) { word++; continue }
      const a = span(rand, -wobble[0], wobble[0]) * Math.PI / 180
      const dy = span(rand, -wobble[1], wobble[1])
      const cx = it.adv / 2, cy = -36
      const map = (x, y) => {
        const dx = x - cx, ddy = y - cy
        const p = T([ox + it.at + cx + dx * Math.cos(a) - ddy * Math.sin(a), li * lineGap + dy + cy + dx * Math.sin(a) + ddy * Math.cos(a)])
        grow(p)
        return p
      }
      let d = '', low = [0, -1e9]
      const put = (x, y) => { const p = map(x, y); if (p[1] > low[1]) low = p; return `${f1(p[0])} ${f1(p[1])}` }
      for (const c of it.g.getPath(0, 0, 100, {}, it.font).commands) {
        if (c.type === 'Z') d += 'Z'
        else if (c.type === 'Q') d += `Q${put(c.x1, c.y1)} ${put(c.x, c.y)}`
        else if (c.type === 'C') d += `C${put(c.x1, c.y1)} ${put(c.x2, c.y2)} ${put(c.x, c.y)}`
        else d += `${c.type}${put(c.x, c.y)}`
      }
      if (d) { shapes.push(d); wordOf.push(word); if (li === rows.length - 1) lows.push(low) }
    }
  })

  const out = []
  const layer = (fill, stroke, sw, dx = 0, dy = 0) =>
    out.push(`<g fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"${dx || dy ? ` transform="translate(${dx} ${dy})"` : ''}>${shapes.map((d) => `<path d="${d}"/>`).join('')}</g>`)
  let pad

  if (kind === 'hand') {
    // 밑줄 물결: 섞을 때마다 모양이 달라진다
    const y = (rows.length - 1) * lineGap + 24
    const a = span(rand, 0.02, 0.18) * widest, b = span(rand, 0.82, 0.98) * widest
    const waves = Math.max(2, Math.round((b - a) / span(rand, 45, 80)))
    let d = ''
    for (let i = 0; i <= waves; i++) {
      const p = T([a + ((b - a) * i) / waves, y + (i % 2 ? 1 : -1) * span(rand, 1, 4)])
      grow(p)
      d += i ? `T${f1(p[0])} ${f1(p[1])}` : `M${f1(p[0])} ${f1(p[1])}Q${f1(p[0] + 8)} ${f1(p[1] + 6)} ${f1(p[0] + 14)} ${f1(p[1])}`
    }
    layer(colors.hand, colors.hand, 2.5)
    out.push(`<path d="${d}" fill="none" stroke="${colors.mark}" stroke-width="5" stroke-linecap="round"/>`)
    pad = 5
  } else if (kind === 'crayon') {
    // 단어마다 색이 바뀌는 크레용 글씨 + 종이 결
    const half = (i) => colors.words[wordOf[i] % colors.words.length]
    const g = (paint, sw) => `<g stroke-linejoin="round" stroke-width="${sw}">${shapes.map((d, i) => `<path d="${d}" fill="${paint(i)}" stroke="${paint(i)}"/>`).join('')}</g>`
    out.push(g(half, 1), g(() => 'url(#grain)', 1))
    pad = 5
  } else if (kind === 'graffiti') {
    // 흘러내린 페인트
    const pick = lows.slice().sort(() => rand() - 0.5).slice(0, Math.min(3, Math.ceil(lows.length / 2)))
    for (const [x, y] of pick) {
      const len = span(rand, 12, 30)
      shapes.push(`M${f1(x)} ${f1(y - 6)}L${f1(x + 0.1)} ${f1(y + len)}`)
      grow([x, y + len])
    }
    // 스프레이 튄 자국
    const dots = []
    for (let i = 0; i < 26; i++) {
      const s = span(rand, 1, 4.5)
      dots.push(`<circle cx="${f1(span(rand, box[0] - 12, box[2] + 12))}" cy="${f1(span(rand, box[1] - 10, box[3] + 10))}" r="${f1(s)}"/>`)
    }
    out.push(`<g fill="${colors.line}">${dots.join('')}</g>`)
    // 입체 그림자 → 외곽선 → 흰 반사광 → 위아래 두 색 페인트
    for (let i = 5; i > 0; i--) layer(colors.extrude, colors.extrude, 20, i * 2.2, i * 2.4)
    layer(colors.line, colors.line, 20)
    layer('#FFFFFF', '#FFFFFF', 8)
    out.push(`<defs><linearGradient id="spray" gradientUnits="userSpaceOnUse" x1="0" y1="${f1(box[1] + 8)}" x2="0" y2="${f1(box[3] - 12)}"><stop offset=".25" stop-color="${colors.paint}"/><stop offset=".85" stop-color="${colors.paint2}"/></linearGradient></defs>`)
    layer('url(#spray)', 'url(#spray)', 2.5, 1.8, 2.2)
    pad = 22
  } else {
    // 형광펜처럼 한 번 쓱 그은 바탕 + 굵은 마커 글씨
    const swipes = rows.map((row, li) => {
      const o = (widest - row.width) / 2, y = li * lineGap - 30
      const a = T([o - 6, y + span(rand, -6, 6)]), b = T([o + row.width + 6, y + span(rand, -6, 6)])
      const q = T([o + row.width / 2, y + span(rand, -14, 14)])
      for (const [x, yy] of [a, b]) { grow([x - 28, yy - 31]); grow([x + 28, yy + 31]) }
      return `M${f1(a[0])} ${f1(a[1])}Q${f1(q[0])} ${f1(q[1])} ${f1(b[0])} ${f1(b[1])}`
    })
    out.push(`<path d="${swipes.join('')}" fill="none" stroke="${colors.swipe}" stroke-width="62" stroke-linecap="round"/>`)
    layer(colors.pen, colors.pen, 5)
    pad = 4
  }
  return { svg: out.join(''), box: [box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad] }
}

// 글씨를 지정한 칸 안에 꼭 맞게 넣는다
export function fit(art, x, y, w, h) {
  const [x0, y0, x1, y1] = art.box
  const s = Math.min(w / (x1 - x0), h / (y1 - y0))
  const tx = x + w / 2 - ((x0 + x1) / 2) * s, ty = y + h / 2 - ((y0 + y1) / 2) * s
  return { svg: `<g transform="translate(${f1(tx)} ${f1(ty)}) scale(${Math.round(s * 1e4) / 1e4})">${art.svg}</g>`, w: (x1 - x0) * s, h: (y1 - y0) * s }
}
