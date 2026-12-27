/** SOS 를 확인한 뒤 전화를 걸 번호. 이 폰에만 저장한다 */
const KEY = 'kkiri.sosTel';
export const cleanTel = (t) => String(t || '').replace(/[^\d+]/g, '').slice(0, 16);
export function readSosTel() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return v?.tel ? v : null; } catch { return null; }
}
export function saveSosTel(v) {
  try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); return true; } catch { return false; }
}
/** 01012345678 → 010-1234-5678 */
export function showTel(t) {
  const d = cleanTel(t);
  const m = d.match(/^(02|0\d\d|050\d)(\d{3,4})(\d{4})$/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : d;
}
