// 헷갈리는 글자(0/O, 1/I/L)를 뺀 6자리
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function makeInviteCode() {
  const bytes = crypto.getRandomValues(new Uint32Array(6));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

export const cleanCode = (s) => s.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 6);
