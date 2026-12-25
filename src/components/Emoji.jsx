import { emojiSrc, splitEmoji } from '../emoji.js';

/** 글자 크기에 맞춰 나오는 3D 이모티콘 */
export function Emoji({ e, className = '' }) {
  const src = emojiSrc(e);
  return src ? <img src={src} alt={e} draggable="false" className={`em ${className}`} /> : e;
}

/** 문장 속 이모지까지 3D 그림으로 */
export const EmojiText = ({ children }) => splitEmoji(children).map((part, i) => (i % 2 ? <Emoji key={i} e={part} /> : part));
