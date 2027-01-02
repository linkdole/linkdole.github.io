export function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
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
