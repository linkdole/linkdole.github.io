/**
 * 앱에서 쓰는 이모티콘 그림
 *  - 귤이: 직접 만든 3D 캐릭터 (scripts/gyul3d.py). 글에는 '[안녕!|hi]' 로 적어, 그림을 못 보는 옛 버전에서도 뜻이 통한다
 *  - 나머지: Microsoft Fluent Emoji 3D (MIT, 무료. public/emoji/LICENSE.txt). scripts/fetch_emoji.py 로 고른다
 * 목록에 없는 글자는 휴대폰 기본 이모지로 보인다.
 */
const GYUL = [['hi', '안녕!'], ['love', '사랑해'], ['eat', '밥 먹자'], ['where', '어디야?'], ['coming', '가는 중!'], ['ok', '알겠어!'], ['lol', 'ㅋㅋㅋㅋ'], ['best', '최고!'],
  ['miss', '보고 싶어'], ['athome', '집이야'], ['wait', '기다려 줘'], ['careful', '조심히 와'], ['call', '전화해'], ['thx', '고마워'], ['sorry', '미안해'], ['fight', '힘내!'],
  ['hungry', '배고파'], ['congrats', '축하해!'], ['shock', '헉!'], ['sad', '흑흑'], ['angry', '흥!'], ['money', '용돈 줘'], ['morning', '굿모닝'], ['sleep', '잘 자']].map(([id, say]) => `[${say}|${id}]`);

/** 고르는 판의 묶음. 첫 글자는 묶음 단추에 쓰는 그림 */
export const STICKER_SETS = [
  { id: 'gyul', name: '귤이', list: GYUL },
  { id: 'heart', name: '마음', list: [...'❤🩷🧡💛💚💙💜💕💖💗💓💝💘💔🫶💋💌💐🌹🌷🍀✨🌟'] },
  { id: 'face', name: '표정', list: [...'😍🥰😘🤩😎🥳😂🤣😊😉🤪😋🤗🤭🫡🤔🤫😏🙄😅🫠🥺🥹😭😢😥😩😪😴🥱🥵🥶🤒🤧😱🤯😳😤🤑🤓🤡👻💩🙈'] },
  { id: 'hand', name: '손짓', list: [...'👍👏🙌🙏👌✌🫰👋💪🤝👊🤞🤌👎💯🎉🔥💥'] },
  { id: 'animal', name: '동물', list: [...'🐶🐱🐰🐹🐻🐼🦊🐯🦁🐨🐷🐸🐧🐣🐥🦆🦉🦄🐴🐢🐙🐬🐋🦥🦔🦋'] },
  { id: 'food', name: '음식', list: [...'🍊🍉🍓🍑🍚🍜🍕🍔🍤🍣🍗🥩🥟🍨🍦🍰🎂🍩🍪🍫☕🧋🍻🥂🍼'] },
  { id: 'daily', name: '일상', list: [...'🏡🚗🚌🚕✈🚢🚲🏃🏫🏥🛍🎁💰📱⏰📚💻⚽🏀🎮🎶🎤📷☔🌞🌈☃🎄🏖🏆👑🚀'] },
];
/** 처음에 줄로 보여 줄 것 */
export const STICKER_ROW = [...GYUL.slice(0, 8), '❤', '👍', '😂', '🥹', '🔥', '🎉', ...GYUL.slice(8, 14)];

const LIST = [...new Set([...'🧑👨👩👦👧👴👵👶🧔🌅🌊🌸🎒🎵🏠🏢🚏📍⚡📝🍽🛒🎬⭐', ...STICKER_SETS.slice(1).flatMap((s) => s.list)])];
const KNOWN = new Set(LIST);
const GYUL_ID = Object.fromEntries(GYUL.map((g) => [g, g.slice(g.indexOf('|') + 1, -1)]));
const bare = (e) => String(e || '').replace(/\uFE0F/g, '');

export const gyulOf = (e) => GYUL_ID[e] || null;
export const emojiSrc = (e) => (GYUL_ID[e] ? `./gyul/${GYUL_ID[e]}.webp` : KNOWN.has(bare(e)) ? `./emoji/${bare(e).codePointAt(0).toString(16)}.webp` : null);
export const emojiName = (e) => (GYUL_ID[e] ? e.slice(1, e.indexOf('|')) : e);

const FIND = new RegExp(`(\\[[^\\]|]{1,8}\\|[a-z]+\\]|(?:${LIST.join('|')})\\uFE0F?)`, 'u');
/** 글 속 이모지를 나눈다: '엄마 👍' → ['엄마 ', '👍', ''] */
export const splitEmoji = (text) => String(text).split(FIND);
/** 폰 알림처럼 그림을 못 쓰는 곳: 귤이는 말로 바꾼다 */
export const plainText = (text) => splitEmoji(text).map(emojiName).join('');
