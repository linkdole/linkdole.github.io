/**
 * 앱에서 쓰는 이모티콘 그림: Microsoft Fluent Emoji 3D (MIT, 무료. public/emoji/LICENSE.txt)
 * 목록에 없는 글자는 휴대폰 기본 이모지로 보인다.
 * 그림을 바꾸려면 public/emoji 의 같은 이름 webp 파일만 바꾸면 된다.
 */
const LIST = [...'🧑👨👩👦👧👴👵👶🧔👍🏃🐶🐱🐰🐻🦊🐯🐧🐢🐼🐹🦁🐨🐷🦄🐥❤😂🥹🍊🔥🍚🌅🌊🌸🎂🍜☕🎒⚽🎵💛🎉🏠🏫📚🏢🚏📍⚡📝🍻💩😘😭😴🍽🚗💻🛒🎬🤒✈⭐👏🙏💪'];
const KNOWN = new Set(LIST);
const bare = (e) => String(e || '').replace(/\uFE0F/g, '');

export const emojiSrc = (e) => (KNOWN.has(bare(e)) ? `./emoji/${bare(e).codePointAt(0).toString(16)}.webp` : null);

const FIND = new RegExp(`((?:${LIST.join('|')})\\uFE0F?)`, 'u');
/** 글 속 이모지를 나눈다: '엄마 👍' → ['엄마 ', '👍', ''] */
export const splitEmoji = (text) => String(text).split(FIND);
