import { BellRing, ChevronRight, Hexagon, KeyRound, Plus, ShieldCheck, Siren } from 'lucide-react';
import { Fragment, useState } from 'react';
import { CreateGroupForm, JoinGroupForm } from '../components/GroupForms.jsx';
import { Emoji } from '../components/Emoji.jsx';
import { Sheet } from '../components/ui.jsx';
import { APP_NAME, APP_VERSION } from '../config.js';

// 링크클린 홈페이지 첫 화면과 같은 짜임: 알림 띠, 로고, 큰 카드(순서·숫자), 색 띠, 작은 카드, 아래 고정 단추
const STEPS = [
  ['그룹 만들기', '‘우리 가족’처럼 이름을 정하고 내 얼굴 사진을 고릅니다.'],
  ['코드 보내기', '만들면 나오는 6자리 초대 코드를 카톡으로 보냅니다.'],
  ['가족 입장', '받은 사람은 코드만 넣으면 들어옵니다. 회원가입은 없습니다.'],
  ['함께 보기', '지도에서 서로 어디 있는지, 얼마나 머물렀는지 바로 보입니다.'],
];
const FACTS = [['0원', '모든 기능'], ['무제한', '장소 등록'], ['우리만', '위치 보기']];
const SAMPLE = [['👩', '엄마', '버스 이동 중', '#D9691F'], ['👧', '민지', '학원 45분째', '#B23A5E'], ['👵', '할머니', '집 2시간째', '#5B4B9A']];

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

export default function Welcome({ store, uid, onEnter, initialCode }) {
  const [form, setForm] = useState(initialCode ? 'join' : null);
  return (
    <main className="min-h-dvh bg-paper">
      <div className="bg-deep pt-[env(safe-area-inset-top)] text-white">
        <p className="mx-auto flex max-w-lg items-center gap-2 px-4 py-2 text-[13px]">
          <span className="shrink-0 rounded-md bg-accent px-1.5 text-xs leading-5 font-bold text-ink">{store.isDemo ? '체험' : '안내'}</span>
          {store.isDemo ? '가상 가족으로 바로 눌러 볼 수 있습니다' : '초대 코드를 받은 사람만 들어올 수 있습니다'}
        </p>
      </div>
      <header className="bg-card">
        <div className="mx-auto flex max-w-lg items-center gap-3 px-4 py-3">
          <img src="./icon-192.png" alt="" className="size-11 rounded-xl" />
          <h1 className="font-number text-[28px] leading-none text-deep">{APP_NAME}</h1>
          <span className="text-[14px] font-semibold text-muted">가족 위치 공유</span>
          <span className="ml-auto text-[10px] text-muted">{APP_VERSION}</span>
        </div>
      </header>

      <div className="mx-auto max-w-lg space-y-3 px-3 pt-3 pb-[calc(96px+env(safe-area-inset-bottom))]">
        <section className="relative overflow-hidden rounded-sheet bg-deep px-4 pt-5 pb-4 text-white">
          {/* 앱 아이콘과 같은 그림: 이웃한 두 점과 반경 */}
          <svg viewBox="0 0 200 200" className="absolute -top-12 -right-12 size-48" aria-hidden="true">
            <circle cx="100" cy="100" r="92" fill="#1d5a5f" fillOpacity=".55" />
            <circle cx="78" cy="104" r="22" fill="#f4f1ea" />
            <circle cx="112" cy="104" r="18" fill="#d9691f" stroke="#164f55" strokeWidth="5" />
          </svg>
          <p className="relative w-fit rounded-full bg-tint px-3 py-0.5 text-[13px] font-bold text-deep">우리 가족끼리만</p>
          <p className="relative mt-3 text-[25px] leading-[34px] font-bold">“지금 어디야?”<br /><span className="text-[#F6B27C]">묻지 않아도</span> 보입니다.</p>
          <Steps />
          <dl className="mt-2 grid grid-cols-3 border-t border-white/20 pt-3 text-center">
            {FACTS.map(([big, small]) => (
              <div key={small} className="flex flex-col-reverse"><dt className="text-[13px] text-white/80">{small}</dt><dd className="font-number text-[22px] leading-7">{big}</dd></div>
            ))}
          </dl>
        </section>

        <button type="button" onClick={() => setForm('join')} className="flex w-full items-center justify-between gap-2 rounded-card bg-accent px-4 py-3 text-left text-ink">
          <span><b className="block">초대 코드를 받으셨나요?</b><span className="text-[13px]">6자리를 넣으면 바로 입장</span></span>
          <span className="flex gap-1" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="h-8 w-5 rounded-md bg-paper" />)}</span>
        </button>

        <section className="rounded-sheet bg-card p-4">
          <div className="mb-3 flex items-baseline justify-between"><h2 className="font-bold">들어가면 이렇게 보입니다</h2><span className="text-xs text-muted">예시</span></div>
          <ul className="grid grid-cols-3 gap-2 text-center">
            {SAMPLE.map(([face, name, state, color]) => (
              <li key={name}>
                <span className="mx-auto grid size-14 place-items-center rounded-full border-4 bg-paper text-3xl" style={{ borderColor: color }}><Emoji e={face} /></span>
                <b className="mt-1 block">{name}</b><span className="text-[13px] text-muted">{state}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid grid-cols-2 gap-2" aria-label="할 수 있는 것">
          <Feature icon={BellRing} name="도착·출발 알림" text="집·학교·학원에 오가면 알려 줍니다" tone="bg-tint text-brand" />
          <Feature icon={Siren} name="긴급 SOS" text="2초 누르면 가족 모두에게 보냅니다" tone="bg-[#F8DEDA] text-danger" />
          <Feature icon={Hexagon} name="다녀온 동네" text="함께 걸은 동네가 지도에 칠해집니다" tone="bg-[#FBE6D3] text-[#9A4510]" />
          <Feature icon={ShieldCheck} name="언제든 끄기" text="위치 공유는 설정에서 바로 끕니다" tone="bg-tint text-brand" />
        </section>
        {!store.isDemo && <a href="./?demo=1" className="flex min-h-12 items-center justify-center font-semibold text-brand underline">가상 가족으로 먼저 둘러보기</a>}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 bg-deep px-3 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-lg gap-2">
          <button type="button" onClick={() => setForm('join')} className="flex h-13 shrink-0 items-center gap-1.5 rounded-card bg-white/12 px-4 font-bold text-white"><KeyRound size={18} /> 코드 입장</button>
          <button type="button" onClick={() => setForm('create')} className="flex h-13 flex-1 items-center justify-center gap-1.5 rounded-card bg-accent text-[17px] font-bold text-ink"><Plus size={22} /> 새 그룹 만들기</button>
        </div>
      </div>
      {form === 'create' && <Sheet title="새 그룹 만들기" onClose={() => setForm(null)}><CreateGroupForm store={store} uid={uid} onDone={onEnter} /></Sheet>}
      {form === 'join' && <Sheet title="초대 코드로 입장" onClose={() => setForm(null)}><JoinGroupForm store={store} uid={uid} initialCode={initialCode} onDone={onEnter} /></Sheet>}
    </main>
  );
}
