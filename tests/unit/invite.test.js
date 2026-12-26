import { describe, expect, it } from 'vitest';
import { invitePage, unpackNames } from '../../server/src/invite.js';
import { inviteText, inviteUrl, readInvite } from '../../src/services/invite.js';

const card = { code: 'ABC234', group: '우리 가족', from: '아빠', to: '엄마' };
const packed = inviteUrl(card).split('/').pop();
describe('초대장', () => {
  it('보낸 이름을 서버가 그대로 푼다', () => {
    expect(inviteUrl(card)).toMatch(/\/i\/ABC234\/[\w-]+$/);
    expect(unpackNames(packed)).toEqual({ group: '우리 가족', from: '아빠', to: '엄마' });
    expect(inviteText(card)).toBe('엄마, 아빠님이 끼리 ‘우리 가족’에 초대합니다');
  });
  it('화면: 이름, 폰마다 다른 단추, 남이 넣은 태그는 글자로', () => {
    const android = invitePage('ABC234', packed, 'Android KAKAOTALK');
    expect(android).toContain('엄마, 아빠님이 ‘우리 가족’에 초대합니다');
    expect(android).toContain('intent://join?code=ABC234');
    expect(android).toContain('kakaotalk://web/openExternal');
    expect(invitePage('ABC234', packed, 'iPhone')).toContain('kkiri://join?code=ABC234');
    const bad = inviteUrl({ ...card, group: '<script>x</script>', from: '"><b>' }).split('/').pop();
    expect(invitePage('ABC234', bad)).not.toMatch(/<script>x|님이 ‘<|"><b>님/);
    expect(invitePage('ABC234', '%%%')).toContain('끼리에 초대합니다');
  });
  it('받은 쪽에서 읽기', () => {
    expect(readInvite('kkiri://join?code=ABC234&to=%EC%97%84%EB%A7%88')).toEqual({ code: 'ABC234', to: '엄마' });
    expect(readInvite('https://linkdole.github.io/kkiri/?code=abc234')).toEqual({ code: 'ABC234', to: '' });
    expect(readInvite('https://linkdole.github.io/kkiri/?demo=1')).toBe(null);
  });
});
