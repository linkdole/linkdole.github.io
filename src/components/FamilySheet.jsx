import { Maximize, UserPlus } from 'lucide-react';
import MemberCard from './MemberCard.jsx';
import { QuickButtons } from './QuickSheet.jsx';
import { Button, Sheet } from './ui.jsx';

/** 오른쪽 사람 모양을 누르면: 가족이 지금 어디 있는지 + 모두에게 한마디 */
export default function FamilySheet({ members, locations, places, now, uid, onPick, onQuick, onSendAll, onInvite, onAll, onClose }) {
  return (
    <Sheet title="우리 가족" onClose={onClose}>
      <ul className="no-scrollbar -mx-1 max-h-[46dvh] space-y-1.5 overflow-y-auto px-1">
        {members.map((m) => (
          <li key={m.id}><MemberCard wide member={m} loc={locations[m.id]} places={places} now={now} isMe={m.id === uid} onSelect={() => onPick(m.id)} onQuick={() => onQuick(m)} /></li>
        ))}
      </ul>
      {members.length > 1 && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button tone="soft" className="px-2" disabled={!members.some((m) => locations[m.id])} onClick={onAll}><Maximize size={18} /> 한눈에 보기</Button>
          <Button tone="soft" className="px-2" onClick={onInvite}><UserPlus size={18} /> 초대하기</Button>
        </div>
      )}
      {members.length < 2 ? (
        <div className="mt-4 text-center"><p className="mb-2 text-muted">아직 혼자입니다</p><Button className="w-full" onClick={onInvite}>초대하기</Button></div>
      ) : (
        <><h3 className="mt-4 mb-1 text-sm font-bold">모두에게 한마디</h3><QuickButtons onSend={onSendAll} /></>
      )}
    </Sheet>
  );
}
