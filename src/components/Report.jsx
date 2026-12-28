import { Ban, Copy, Flag } from 'lucide-react';
import { useState } from 'react';
import { APP_VERSION, CONTACT } from '../config.js';
import { block } from '../services/block.js';
import { Button, Sheet } from './ui.jsx';

const WHY = ['욕설·괴롭힘', '불쾌한 사진', '원하지 않는 위치 추적', '그 밖의 문제'];

/** 신고와 차단. what: 문제가 된 것의 번호(사진·메모), 없으면 사람 */
export default function Report({ groupId, uid, name, what, onBlocked, onClose, toast }) {
  const [why, setWhy] = useState(null);
  const [sure, setSure] = useState(false);
  const body = `신고 이유: ${why || ''}\n그룹 번호: ${groupId}\n대상 번호: ${uid}${what ? `\n기록 번호: ${what}` : ''}\n앱 버전: ${APP_VERSION}\n\n있었던 일을 적어 주세요:\n`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${CONTACT}\n${body}`); toast('신고 내용을 복사했습니다'); } catch { toast(`${CONTACT} 로 보내 주세요`); }
  };
  return (
    <Sheet title={`${name} 신고·차단`} onClose={onClose}>
      <h3 className="mb-2 text-sm font-bold">무엇이 문제인가요?</h3>
      <div role="group" aria-label="신고 이유" className="grid grid-cols-2 gap-2">
        {WHY.map((w) => <button key={w} type="button" aria-pressed={why === w} onClick={() => setWhy(w)} className={`min-h-12 rounded-card px-2 text-[15px] font-semibold ${why === w ? 'bg-brand text-white' : 'bg-paper'}`}>{w}</button>)}
      </div>
      {why ? (
        <a href={`mailto:${CONTACT}?subject=${encodeURIComponent('[끼리] 신고')}&body=${encodeURIComponent(body)}`} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-card bg-accent font-bold text-ink"><Flag size={18} /> 메일로 신고 보내기</a>
      ) : <p className="mt-3 text-[13px] text-muted">이유를 고르면 신고 메일이 만들어집니다</p>}
      {why && <button type="button" onClick={copy} className="mx-auto mt-1 flex min-h-11 items-center gap-1.5 px-3 text-[13px] font-semibold text-muted"><Copy size={14} /> 메일 앱이 없으면 내용 복사</button>}
      <p className="mt-1 text-[13px] text-muted">받은 신고는 24시간 안에 확인하고, 문제가 있으면 내용을 지우거나 이용을 막습니다.</p>
      <div className="mt-4 border-t border-line pt-4">
        <p className="mb-3 text-[15px]">차단하면 이 사람의 위치, 메시지, 사진, SOS가 내 폰에 보이지 않습니다. 상대에게는 알리지 않습니다.<span className="mt-1 block text-[13px] text-muted">내 위치도 안 보이게 하려면 설정에서 위치 공유를 끄거나 그룹에서 나가세요.</span></p>
        <Button tone={sure ? 'danger' : 'soft'} className="w-full" onClick={() => { if (!sure) { setSure(true); return; } block(groupId, uid, name); toast(`${name} 님을 차단했습니다`); onBlocked?.(); onClose(); }}><Ban size={18} /> {sure ? '정말 차단' : '차단하기'}</Button>
      </div>
    </Sheet>
  );
}
