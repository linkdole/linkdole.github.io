import { SERVER_URL } from '../config.js';
import { cleanCode } from './inviteCode.js';

/** 이름은 주소에 그대로 드러나지 않게, 짧게 묶어서 넣는다. 서버(server/src/invite.js)가 푼다 */
const pack = (list) => btoa(String.fromCharCode(...new TextEncoder().encode(list.join('\n')))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const inviteUrl = ({ code, group, from, to }) => `${SERVER_URL}/i/${code}/${pack([group, from, to || ''])}`;
export const inviteText = ({ group, from, to }) => `${to ? `${to}, ` : ''}${from}님이 끼리 ‘${group}’에 초대합니다`;

/** 초대장에서 넘어온 주소(웹 ?code=&to= 또는 앱 kkiri://join?code=&to=)를 읽는다 */
export function readInvite(url) {
  try {
    const q = new URL(url).searchParams;
    const code = cleanCode(q.get('code') || '');
    return code.length === 6 ? { code, to: (q.get('to') || '').slice(0, 12) } : null;
  } catch {
    return null;
  }
}
