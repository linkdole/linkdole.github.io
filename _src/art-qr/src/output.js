import jsQR from 'jsqr'

export async function toCanvas(art, width) {
  const url = URL.createObjectURL(new Blob([art.sized(width)], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url })
    const cv = document.createElement('canvas')
    cv.width = width
    cv.height = Math.round(width * art.ratio)
    cv.getContext('2d', { willReadFrequently: width < 1500 }).drawImage(img, 0, 0, cv.width, cv.height)
    return cv
  } finally { URL.revokeObjectURL(url) }
}

// 완성된 그림을 실제로 읽어 보고 넣은 내용과 똑같은지 확인
export async function scanCheck(art, text) {
  for (const w of [720, 480, 1000]) {
    const cv = await toCanvas(art, w)
    const { data, width, height } = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height)
    if (jsQR(data, width, height, { inversionAttempts: 'dontInvert' })?.data === text) return true
  }
  return false
}

export async function pngBlob(art) {
  const cv = await toCanvas(art, 2400)
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('png'))), 'image/png'))
}

export async function save(filename, blob) {
  // Claude 안에서 열었을 때는 전용 저장 기능을, 일반 웹에서는 보통 다운로드를 쓴다
  if (window.claude?.use) {
    const d = await window.claude.use('downloads')
    if (!d) throw new Error('unavailable')
    await d.save({ filename, data: blob })
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
