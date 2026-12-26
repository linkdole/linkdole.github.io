import { Share } from '@capacitor/share';
import { MessageCircleHeart } from 'lucide-react';
import { useState } from 'react';
import { WEB_URL } from '../config.js';
import { isNative } from '../native/bridge.js';
import { inviteText, inviteUrl } from '../services/invite.js';
import { Button, Sheet, TextField } from './ui.jsx';

/** 초대하기: 받을 사람 이름을 적으면 초대장이 만들어지고, 카톡·문자로 보낸다 */
export default function InviteSheet({ demo, group, code, onClose, toast }) {
  const [to, setTo] = useState('');
  const name = to.trim();
  const card = { code, group: group.name, from: group.nickname, to: name };
  const copy = async (text, done) => {
    try { await navigator.clipboard.writeText(text); toast(done); } catch { toast('복사하지 못했습니다. 다시 눌러 주세요.'); }
  };
  const send = async () => {
    const data = { text: inviteText(card), url: demo ? `${WEB_URL}?demo=1` : inviteUrl(card) };
    try {
      if (isNative) await Share.share(data);
      else if (navigator.share) await navigator.share(data);
      else return copy(`${data.text}\n${data.url}`, '초대장을 복사했습니다. 카톡에 붙여 넣어 보내세요');
      onClose();
    } catch { /* 보내기 창을 닫은 경우 */ }
    return undefined;
  };
  return (
    <Sheet title="초대하기" onClose={onClose}>
      <div className="relative overflow-hidden rounded-sheet bg-deep px-5 pt-5 text-white">
        <p className="min-h-6 text-[15px] font-semibold text-[#F6B27C]">{name ? `${name}에게` : '초대장'}</p>
        <p className="mt-0.5 text-[21px] leading-[30px] font-bold">{group.nickname}님이 ‘{group.name}’에 초대합니다</p>
        <img src="./invite-gyul.webp" alt="" className="mx-auto mt-2 mb-4 h-32 w-auto" />
      </div>
      <div className="mt-4"><TextField label="받을 사람 (안 적어도 됩니다)" maxLength={12} placeholder="예: 엄마" value={to} onChange={(e) => setTo(e.target.value)} /></div>
      <Button className="mt-3 h-14 w-full !bg-accent text-[17px] !text-ink" disabled={!code} onClick={send}><MessageCircleHeart size={21} /> 초대장 보내기</Button>
      <p className="mt-2 text-center text-[13px] text-muted">카톡이나 문자를 골라 보내면, 받은 사람은 눌러서 들어옵니다</p>
      <button type="button" onClick={() => copy(code, '초대 코드를 복사했습니다')} className="mx-auto mt-1 block min-h-11 px-3 text-[13px] text-muted">말로 알려 줄 때는 코드 <b data-testid="invite-code" className="tracking-wider text-ink">{code || '······'}</b></button>
    </Sheet>
  );
}
