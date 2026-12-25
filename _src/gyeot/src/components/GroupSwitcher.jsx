import { Check, KeyRound, Plus } from 'lucide-react';
import { useState } from 'react';
import { CreateGroupForm, JoinGroupForm } from './GroupForms.jsx';
import { Button, Sheet } from './ui.jsx';

/** 그룹 전환 + 다른 그룹 추가 */
export default function GroupSwitcher({ store, uid, groups, activeId, onPick, onClose, initialForm = null, initialCode = '' }) {
  const [form, setForm] = useState(initialForm);
  if (form === 'create') return <Sheet title="새 그룹 만들기" onClose={onClose}><CreateGroupForm store={store} uid={uid} onDone={onPick} /></Sheet>;
  if (form === 'join') return <Sheet title="초대 코드로 입장" onClose={onClose}><JoinGroupForm store={store} uid={uid} initialCode={initialCode} onDone={onPick} /></Sheet>;
  return (
    <Sheet title="그룹 전환" onClose={onClose}>
      <div className="mb-3">
        {groups.map((g) => (
          <button key={g.id} type="button" onClick={() => onPick(g.id)} aria-current={g.id === activeId} className="flex w-full items-center gap-3 border-b border-line py-3 text-left last:border-0">
            <span className="grid size-10 shrink-0 place-items-center rounded-full text-xl" style={{ border: `3px solid ${g.color}` }}>{g.emoji}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">{g.name}</span>
              <span className="block text-[13px] text-muted">{g.nickname}, {g.sharing ? '위치 공유 중' : '위치 공유 꺼짐'}</span>
            </span>
            {g.id === activeId && <Check size={22} className="text-brand" aria-label="지금 보는 그룹" />}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button tone="soft" onClick={() => setForm('create')}><Plus size={18} /> 새 그룹</Button>
        <Button tone="soft" onClick={() => setForm('join')}><KeyRound size={18} /> 코드로 입장</Button>
      </div>
    </Sheet>
  );
}
