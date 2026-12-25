import { KeyRound, Plus } from 'lucide-react';
import { useState } from 'react';
import { CreateGroupForm, JoinGroupForm } from '../components/GroupForms.jsx';
import { Sheet } from '../components/ui.jsx';
import { APP_NAME, APP_VERSION } from '../config.js';

/** 이웃한 두 점과 반경 원: 앱 아이콘과 같은 그림 */
function Mark() {
  return (
    <svg viewBox="0 0 360 300" className="w-full max-w-sm" aria-hidden="true">
      <g fill="none" stroke="#1d5a5f" strokeWidth="14" strokeLinecap="round">
        <path d="M-10 70 H130 L190 130 H380" />
        <path d="M60 -10 V310" />
        <path d="M-10 230 H230 L300 310" />
        <path d="M270 -10 V130" />
      </g>
      <circle cx="180" cy="150" r="104" fill="#0b3b40" fillOpacity=".55" stroke="#f4f1ea" strokeWidth="5" strokeDasharray="1 15" strokeLinecap="round" />
      <circle cx="150" cy="150" r="45" fill="#f4f1ea" />
      <circle cx="216" cy="150" r="37" fill="#d9691f" stroke="#0b3b40" strokeWidth="8" />
    </svg>
  );
}

export default function Welcome({ store, uid, onEnter, initialCode }) {
  const [form, setForm] = useState(initialCode ? 'join' : null);
  return (
    <main className="flex min-h-dvh flex-col bg-deep text-white">
      <div className="flex flex-1 items-center justify-center overflow-hidden px-3 pt-[env(safe-area-inset-top)]">
        <Mark />
      </div>
      <div className="mx-auto w-full max-w-lg px-5 pb-[calc(20px+env(safe-area-inset-bottom))]">
        <h1 className="font-number text-6xl leading-none">{APP_NAME}</h1>
        <p className="mt-3 mb-6 text-lg leading-7">지금 어디쯤인지, 가족끼리만 봅니다.</p>
        <div className="space-y-2">
          <button type="button" onClick={() => setForm('create')} className="flex min-h-16 w-full items-center gap-3 rounded-sheet bg-accent px-5 text-left text-lg font-bold text-ink">
            <Plus size={24} /> 새 그룹 만들기
          </button>
          <button type="button" onClick={() => setForm('join')} className="flex min-h-16 w-full items-center gap-3 rounded-sheet bg-paper px-5 text-left text-lg font-bold text-ink">
            <KeyRound size={22} /> 초대 코드로 입장
          </button>
        </div>
        <p className="mt-4 text-[13px] leading-5 text-white/75">
          들어온 그룹 사람에게만 내 위치가 보이고, 설정에서 언제든 끌 수 있습니다.
          {store.isDemo && ' 지금은 체험 모드라 가상 가족이 나옵니다.'}
          <span className="ml-2 text-[10px] text-white/60">{APP_VERSION}</span>
        </p>
      </div>
      {form === 'create' && <Sheet title="새 그룹 만들기" onClose={() => setForm(null)}><CreateGroupForm store={store} uid={uid} onDone={onEnter} /></Sheet>}
      {form === 'join' && <Sheet title="초대 코드로 입장" onClose={() => setForm(null)}><JoinGroupForm store={store} uid={uid} initialCode={initialCode} onDone={onEnter} /></Sheet>}
    </main>
  );
}
