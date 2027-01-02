import jsQR from 'jsqr'
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import zxingUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { Muxer, ArrayBufferTarget } from 'mp4-muxer'

prepareZXingModule({ overrides: { locateFile: (path, prefix) => (path.endsWith('.wasm') ? zxingUrl : prefix + path) } })

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
async function picture(src) {
  const img = new Image()
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = src })
  return img
}
async function drawSvg(svg, w, h) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const img = await picture(url)
    const cv = canvas(w, h)
    cv.getContext('2d').drawImage(img, 0, 0, w, h)
    return cv
  } finally { URL.revokeObjectURL(url) }
}
export const toCanvas = (art, width) => drawSvg(art.sized(width), width, Math.round(width * art.ratio))

// 완성된 그림을 여러 조건으로 직접 읽어 본다. 그대로 / 작고 흐리게 / 기울고 어둡게 — 서로 다른 판독기 두 개가 셋 다 읽어야 통과
export async function scanCheck(art, text) {
  const full = await toCanvas(art, 900)
  const read = (cv) => {
    const { data, width, height } = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height)
    return jsQR(data, width, height, { inversionAttempts: 'dontInvert' })?.data === text
  }
  const plain = (w) => { const c = canvas(w, Math.round(w * art.ratio)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(full, 0, 0, c.width, c.height); return c }
  const blurred = (w) => { const small = plain(Math.round(w * 0.55)), c = canvas(w, Math.round(w * art.ratio)); c.getContext('2d').drawImage(small, 0, 0, c.width, c.height); return c }
  const tilted = (w) => {
    const c = canvas(Math.round(w * 1.2), Math.round(w * art.ratio * 1.15)), g = c.getContext('2d')
    g.fillStyle = '#9A9A9A'; g.fillRect(0, 0, c.width, c.height)
    g.translate(c.width / 2, c.height / 2); g.transform(1, 0.05, -0.09, 0.96, 0, 0); g.rotate(0.12)
    g.drawImage(plain(w), -w / 2, (-w * art.ratio) / 2)
    g.setTransform(1, 0, 0, 1, 0, 0)
    const shade = g.createLinearGradient(0, 0, c.width, 0); shade.addColorStop(0, 'rgba(0,0,0,.45)'); shade.addColorStop(1, 'rgba(0,0,0,.05)')
    g.fillStyle = shade; g.fillRect(0, 0, c.width, c.height)
    return c
  }
  if (![plain, blurred, tilted].every((make) => [640, 500, 800].some((w) => read(make(w))))) return false
  for (const cv of [plain(900), plain(560), blurred(620), tilted(700), tilted(460)]) {
    const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height)
    const found = await readBarcodes(px, { formats: ['QRCode'], tryHarder: true, maxNumberOfSymbols: 1 })
    if (!found.some((f) => f.text === text)) return false
  }
  return true
}

export async function pngBlob(art) {
  const cv = await toCanvas(art, 2400)
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('png'))), 'image/png'))
}

// 스티커가 하나씩 톡톡 붙는 5초 영상
export async function mp4Blob(art, pictures, onProgress) {
  if (!('VideoEncoder' in window)) throw new Error('novideo')
  const W = 1080, H = Math.round((W * art.ratio) / 2) * 2, FPS = 30, N = FPS * 5
  let pickd = null
  for (const [codec, kind] of [['avc1.640028', 'avc'], ['avc1.4d0028', 'avc'], ['avc1.42e028', 'avc'], ['vp09.00.40.08', 'vp9']]) {
    const config = { codec, width: W, height: H, bitrate: 6e6, framerate: FPS }
    try { if ((await VideoEncoder.isConfigSupported(config)).supported) { pickd = [config, kind]; break } } catch { /* 다음 방식 */ }
  }
  if (!pickd) throw new Error('novideo')
  const { bare, put, scale, ox, oy, width } = art.pieces
  const back = await drawSvg(bare(W), W, H), k = W / width
  const imgs = await Promise.all(put.map((p) => picture(pictures[p.name])))
  const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: pickd[1], width: W, height: H }, fastStart: 'in-memory' })
  let failed = null
  const enc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => { failed = e } })
  enc.configure(pickd[0])
  const cv = canvas(W, H), g = cv.getContext('2d')
  const pop = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2)
  for (let f = 0; f < N; f++) {
    const sec = f / FPS
    g.drawImage(back, 0, 0)
    put.forEach((p, i) => {
      const s = pop((sec - 0.35 - i * 0.28) / 0.45)
      if (!s) return
      const wob = i === 0 && sec > 2.3 && sec < 3.1 ? Math.sin((sec - 2.3) * 15.7) * 3 : 0
      const z = p.size * scale * k * s
      g.save(); g.translate((ox + p.x) * scale * k, (oy + p.y) * scale * k); g.rotate(((p.rot + wob) * Math.PI) / 180)
      g.drawImage(imgs[i], -z / 2, -z / 2, z, z); g.restore()
    })
    const frame = new VideoFrame(cv, { timestamp: Math.round((f * 1e6) / FPS), duration: Math.round(1e6 / FPS) })
    enc.encode(frame, { keyFrame: f % FPS === 0 }); frame.close()
    if (failed) throw failed
    if (enc.encodeQueueSize > 4 || f % 10 === 0) { onProgress?.(f / N); await new Promise((r) => setTimeout(r, enc.encodeQueueSize > 4 ? 12 : 0)) }
  }
  await enc.flush()
  if (failed) throw failed
  muxer.finalize()
  return new Blob([muxer.target.buffer], { type: 'video/mp4' })
}

export function save(filename, blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
