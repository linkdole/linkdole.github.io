import { BellRing, ChevronRight, Hexagon, Plus, ShieldCheck, Siren } from 'lucide-react';
import { Fragment, useState } from 'react';
import { CreateGroupForm, JoinGroupForm } from '../components/GroupForms.jsx';
import { Sheet, TopBar } from '../components/ui.jsx';
import { APP_NAME, APP_TAGLINE, APP_VERSION } from '../config.js';
import { isNative } from '../native/bridge.js';
import { cleanCode } from '../services/inviteCode.js';

// 첫 화면 한 장에 이름·한 줄·초대 코드·새 그룹이 다 들어오고, 설명은 아래로 내리면 나온다
const STEPS = [
  ['그룹 만들기', '‘우리 가족’처럼 이름을 정하고 내 얼굴 사진을 고릅니다.'],
  ['코드 보내기', '만들면 나오는 6자리 초대 코드를 카톡으로 보냅니다.'],
  ['가족 입장', '받은 사람은 코드만 넣으면 들어옵니다. 회원가입은 없습니다.'],
  ['함께 보기', '지도에서 서로 어디 있는지, 얼마나 머물렀는지 바로 보입니다.'],
];
function Steps() {
  const [open, setOpen] = useState(0);
  return (
    <div className="mt-4">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-[14px] font-bold text-[#F6B27C]">시작하는 순서</h2>
        <span className="text-xs text-white/75">눌러서 설명 보기</span>
      </div>
      <div className="flex items-stretch">
        {STEPS.map(([name], i) => (
          <Fragment key={name}>
            {i > 0 && <ChevronRight size={14} className="-mx-px shrink-0 self-center text-[#F6B27C]" aria-hidden="true" />}
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(i)}
              className={`flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-card py-2.5 ${open === i ? 'bg-paper text-ink' : 'bg-white/10 text-white'}`}>
              <span className={`grid size-9 place-items-center rounded-full font-number text-lg ${open === i ? 'bg-deep text-white' : 'bg-accent text-ink'}`}>{i + 1}</span>
              <span className="text-xs font-bold whitespace-nowrap">{name}</span>
            </button>
          </Fragment>
        ))}
      </div>
      <p aria-live="polite" className="mt-2 min-h-11 text-[14px] leading-[22px] text-white/90">{STEPS[open][1]}</p>
    </div>
  );
}

function Feature({ icon: Icon, name, text, tone }) {
  return (
    <div className="rounded-card bg-card p-3.5">
      <span className={`mb-2 grid size-10 place-items-center rounded-full ${tone}`}><Icon size={20} /></span>
      <h3 className="font-bold">{name}</h3>
      <p className="text-[13px] leading-5 text-muted">{text}</p>
    </div>
  );
}

/** 초대 코드 6칸. 실제 입력칸 하나를 투명하게 겹쳐 붙여넣기와 자동완성이 그대로 된다 */
function CodeBoxes({ code, onChange }) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="relative">
      <div className="grid grid-cols-6 gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={`grid h-14 place-items-center rounded-card bg-paper font-number text-[28px] leading-none text-ink ${focused && i === Math.min(code.length, 5) ? 'ring-3 ring-accent' : ''}`}>{code[i] || ''}</span>
        ))}
      </div>
      <input value={code} onChange={(e) => onChange(cleanCode(e.target.value))} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        aria-label="초대 코드 6자리" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go"
        className="absolute inset-0 h-full w-full cursor-text bg-transparent text-[16px] text-transparent caret-transparent opacity-0" />
    </div>
  );
}

export default function Welcome({ store, uid, onEnter, initialCode }) {
  const [code, setCode] = useState(cleanCode(initialCode || ''));
  const [form, setForm] = useState(initialCode ? 'join' : null);
  const typeCode = (v) => {
    setCode(v);
    if (v.length === 6) { document.activeElement?.blur(); setForm('join'); }
  };
  return (
    <main className="min-h-dvh bg-paper">
      <TopBar>
        <img src="./icon.png" alt="" className="size-9 rounded-[10px]" />
        <h1 className="font-number text-[26px] leading-none text-deep">{APP_NAME}</h1>
        {store.isDemo && <span className="rounded-md bg-accent px-1.5 text-xs leading-5 font-bold text-ink">체험</span>}
        <span className="ml-auto text-[10px] text-muted">{APP_VERSION}</span>
      </TopBar>

      <div className="mx-auto max-w-lg px-3 pt-3 pb-[calc(28px+env(safe-area-inset-bottom))]">
        <section className="relative overflow-hidden rounded-sheet bg-deep px-4 pt-6 pb-4 text-white">
          {/* 앱 아이콘과 같은 그림: 이웃한 두 점과 반경 */}
          <svg viewBox="0 0 200 200" className="absolute -top-16 -right-14 size-48" aria-hidden="true">
            <circle cx="100" cy="100" r="92" fill="#1d5a5f" fillOpacity=".55" />
            <circle cx="78" cy="112" r="20" fill="#f4f1ea" />
            <circle cx="109" cy="112" r="16" fill="#d9691f" stroke="#164f55" strokeWidth="5" />
          </svg>
          <p className="relative text-[27px] leading-[36px] font-bold">{APP_TAGLINE[0]}<br />{APP_TAGLINE[1]}</p>

          <div className="mt-6 mb-2 flex items-baseline justify-between gap-2">
            <h2 className="font-bold">초대 코드 6자리</h2>
            {code.length === 6
              ? <button type="button" onClick={() => setForm('join')} className="-my-2 min-h-11 font-bold text-[#F6B27C] underline">입장하기</button>
              : <span className="text-[13px] text-white/75">다 넣으면 바로 입장</span>}
          </div>
          <CodeBoxes code={code} onChange={typeCode} />

          <p className="my-3 text-center text-[13px] text-white/75">코드가 없으면</p>
          <button type="button" onClick={() => setForm('create')} className="flex h-14 w-full items-center justify-center gap-1.5 rounded-card bg-accent text-[17px] font-bold text-ink"><Plus size={22} /> 새 그룹 만들기</button>
          <p className="mt-4 text-center text-[14px] font-semibold text-white/90">0원 · 장소 무제한 · 우리끼리만</p>
        </section>

        {!isNative && /Android/.test(navigator.userAgent) && (
          <a href="../gyeot-app/" className="mt-3 flex min-h-14 items-center justify-between rounded-sheet bg-card px-5 py-3">
            <span><span className="block font-bold">앱으로 설치하기</span><span className="block text-[13px] text-muted">앱을 닫아도 서로 보입니다</span></span><ChevronRight size={20} />
          </a>
        )}

        <section className="mt-3 rounded-sheet bg-deep px-4 pt-0.5 pb-3 text-white"><Steps /></section>

        <section className="mt-3 grid grid-cols-2 gap-2" aria-label="할 수 있는 것">
          <Feature icon={BellRing} name="도착·출발 알림" text="집·학교·학원에 오가면 알려 줍니다" tone="bg-tint text-brand" />
          <Feature icon={Siren} name="긴급 SOS" text="2초 누르면 가족 모두에게 보냅니다" tone="bg-[#F8DEDA] text-danger" />
          <Feature icon={Hexagon} name="다녀온 동네" text="함께 걸은 동네가 지도에 칠해집니다" tone="bg-[#FBE6D3] text-[#9A4510]" />
          <Feature icon={ShieldCheck} name="언제든 끄기" text="위치 공유는 설정에서 바로 끕니다" tone="bg-tint text-brand" />
        </section>
        {!store.isDemo && <a href="./?demo=1" className="mt-2 flex min-h-12 items-center justify-center font-semibold text-brand underline">가상 가족으로 먼저 둘러보기</a>}
      </div>
      {form === 'create' && <Sheet title="새 그룹 만들기" onClose={() => setForm(null)}><CreateGroupForm store={store} uid={uid} onDone={onEnter} /></Sheet>}
      {form === 'join' && <Sheet title="초대 코드로 입장" onClose={() => setForm(null)}><JoinGroupForm store={store} uid={uid} initialCode={code} onDone={onEnter} /></Sheet>}
    </main>
  );
}
