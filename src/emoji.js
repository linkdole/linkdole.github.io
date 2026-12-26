import { PICTURE_SETS } from './stickers.data.js';

/**
 * 앱에서 쓰는 이모티콘 그림
 *  - 냥이·풍선 글씨: 대표님이 만든 그림. 찍어찍어·그림: 찍어찍어! 앱의 팩 (scripts/stickers)
 *  - 귤이: 직접 만든 3D 캐릭터 (scripts/gyul3d.py). 글에는 '[안녕!|hi]' 로 적어, 그림을 못 보는 옛 버전에서도 뜻이 통한다
 *  - 나머지: Microsoft Fluent Emoji 3D (MIT, 무료. public/emoji/LICENSE.txt). scripts/fetch_emoji.py 로 고른다
 * 목록에 없는 글자는 휴대폰 기본 이모지로 보인다.
 */
const GYUL = [['hi', '안녕!'], ['love', '사랑해'], ['eat', '밥 먹자'], ['where', '어디야?'], ['coming', '가는 중!'], ['ok', '알겠어!'], ['lol', 'ㅋㅋㅋㅋ'], ['best', '최고!'],
  ['miss', '보고 싶어'], ['athome', '집이야'], ['wait', '기다려 줘'], ['careful', '조심히 와'], ['call', '전화해'], ['thx', '고마워'], ['sorry', '미안해'], ['fight', '힘내!'],
  ['hungry', '배고파'], ['congrats', '축하해!'], ['shock', '헉!'], ['sad', '흑흑'], ['angry', '흥!'], ['money', '용돈 줘'], ['morning', '굿모닝'], ['sleep', '잘 자']].map(([id, say]) => `[${say}|${id}]`);

/** 고르는 판의 묶음. 첫 글자는 묶음 단추에 쓰는 그림 */
export const STICKER_SETS = [
  ...PICTURE_SETS,
  { id: 'gyul', name: '귤이', list: GYUL },
  { id: 'heart', name: '마음', list: [...'❤🩷🧡💛💚💙💜💕💖💗💓💝💘💔🫶💋💌💐🌹🌷🍀✨🌟'] },
  { id: 'face', name: '표정', list: [...'😍🥰😘🤩😎🥳😂🤣😊😉🤪😋🤗🤭🫡🤔🤫😏🙄😅🫠🥺🥹😭😢😥😩😪😴🥱🥵🥶🤒🤧😱🤯😳😤🤑🤓🤡👻💩🙈'] },
  { id: 'hand', name: '손짓', list: [...'👍👏🙌🙏👌✌🫰👋💪🤝👊🤞🤌👎💯🎉🔥💥'] },
  { id: 'animal', name: '동물', list: [...'🐶🐱🐰🐹🐻🐼🦊🐯🦁🐨🐷🐸🐧🐣🐥🦆🦉🦄🐴🐢🐙🐬🐋🦥🦔🦋'] },
  { id: 'food', name: '음식', list: [...'🍊🍉🍓🍑🍚🍜🍕🍔🍤🍣🍗🥩🥟🍨🍦🍰🎂🍩🍪🍫☕🧋🍻🥂🍼'] },
  { id: 'daily', name: '일상', list: [...'🏡🚗🚌🚕✈🚢🚲🏃🏫🏥🛍🎁💰📱⏰📚💻⚽🏀🎮🎶🎤📷☔🌞🌈☃🎄🏖🏆👑🚀'] },
];
/** 처음에 줄로 보여 줄 것 */
export const STICKER_ROW = [...PICTURE_SETS[0].list.slice(0, 4), ...PICTURE_SETS[1].list, ...PICTURE_SETS[0].list.slice(4), ...PICTURE_SETS[2].list.slice(0, 12)];

const LIST = [...new Set([...'🧑👨👩👦👧👴👵👶🧔🌅🌊🌸🎒🎵🏠🏢🚏📍⚡📝🍽🛒🎬⭐', ...STICKER_SETS.filter((s) => !s.list[0].startsWith('[')).flatMap((s) => s.list)])];
const KNOWN = new Set(LIST);
/** 그림 이모티콘: '[말|이름]' → 파일. 말이 바뀌어도 이름으로 찾는다 */
const FILE = Object.fromEntries([...GYUL.map((g) => [g, 'gyul']), ...PICTURE_SETS.flatMap((s) => s.list.map((g) => [g, 'stickers']))].map(([g, dir]) => { const id = g.slice(g.indexOf('|') + 1, -1); return [id, `./${dir}/${id}.webp`]; }));
const idOf = (e) => /^\[[^\]|]+\|([a-z]+)\]$/.exec(e || '')?.[1];
const bare = (e) => String(e || '').replace(/\uFE0F/g, '');

/** 그림 이모티콘(크게 보여 주는 것)인지 */
export const isPicture = (e) => Boolean(FILE[idOf(e)]);
export const emojiSrc = (e) => (isPicture(e) ? FILE[idOf(e)] : KNOWN.has(bare(e)) ? `./emoji/${bare(e).codePointAt(0).toString(16)}.webp` : null);
export const emojiName = (e) => (isPicture(e) ? e.slice(1, e.indexOf('|')) : e);

const FIND = new RegExp(`(\\[[^\\]|]{1,16}\\|[a-z]+\\]|(?:${LIST.join('|')})\\uFE0F?)`, 'u');
/** 글 속 이모지를 나눈다: '엄마 👍' → ['엄마 ', '👍', ''] */
export const splitEmoji = (text) => String(text).split(FIND);
/** 폰 알림처럼 그림을 못 쓰는 곳: 귤이는 말로 바꾼다 */
export const plainText = (text) => splitEmoji(text).map(emojiName).join('');
