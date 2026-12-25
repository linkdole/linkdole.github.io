import { REACTIONS } from '../config.js';

export const MAX_STICKERS = 99;
/** 스티커를 여러 번 누르면 '❤️×12' 처럼 한 번에 묶어 보낸다 */
export const packSticker = (emoji, count) => (count > 1 ? `${emoji}×${Math.min(MAX_STICKERS, count)}` : emoji);
export function readSticker(text) {
  const [emoji, n] = String(text || '').split('×');
  if (!REACTIONS.includes(emoji) || (n !== undefined && !/^\d{1,2}$/.test(n))) return null;
  return { emoji, count: n ? Number(n) : 1 };
}
