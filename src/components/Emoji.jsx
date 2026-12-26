import { placeSrc } from '../config.js';
import { emojiName, emojiSrc, isPicture, splitEmoji } from '../emoji.js';

/** 글자 크기에 맞춰 나오는 3D 이모티콘 */
export function Emoji({ e, className = '', lazy }) {
  const src = emojiSrc(e);
  return src ? <img src={src} alt={emojiName(e)} draggable="false" loading={lazy ? 'lazy' : undefined} className={`em ${isPicture(e) ? 'pic' : ''} ${className}`} /> : emojiName(e);
}

/** 문장 속 이모지까지 3D 그림으로 */
export const EmojiText = ({ children }) => splitEmoji(children).map((part, i) => (i % 2 ? <Emoji key={i} e={part} /> : part));

/** 장소 종류를 나타내는 입체 건물 그림 */
export const PlaceIcon = ({ kind, size = 44, className = '' }) => (
  <img src={placeSrc(kind)} alt="" draggable="false" width={size} height={size} className={`max-w-none shrink-0 object-contain ${className}`} style={{ width: size, height: size }} />
);
