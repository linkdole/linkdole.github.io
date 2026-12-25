import { emojiSrc } from '../emoji.js';

export const MAX_STICKERS = 99;
/** 스티커를 여러 번 누르면 '❤️×12' 처럼 한 번에 묶어 보낸다 */
export const packSticker = (emoji, count) => (count > 1 ? `${emoji}×${Math.min(MAX_STICKERS, count)}` : emoji);
export function readSticker(text) {
  const [emoji, n, more] = String(text || '').split('×');
  if (more !== undefined || !emojiSrc(emoji) || (n !== undefined && !/^\d{1,2}$/.test(n))) return null;
  return { emoji, count: n ? Number(n) : 1 };
}

/** 최근에 쓴 것을 앞에 둔다. 이 폰에만 기억한다 */
const KEY = 'kkiri.stickers';
export function recentStickers() {
  try { return (JSON.parse(localStorage.getItem(KEY)) || []).filter(emojiSrc).slice(0, 8); } catch { return []; }
}
export function rememberSticker(e) {
  const next = [e, ...recentStickers().filter((x) => x !== e)].slice(0, 8);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* 기억하지 못해도 된다 */ }
}
