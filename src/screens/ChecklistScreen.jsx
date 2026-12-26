import { useState } from 'react';
import { Check, ChevronDown, RotateCcw } from 'lucide-react';
import ExpertTip from '../components/ExpertTip.jsx';
import MirrorGuide from '../components/MirrorGuide.jsx';
import SuspectGuide from '../components/SuspectGuide.jsx';
import { ProgressBar, ScreenTitle, ScrollScreen, Segmented } from '../components/ui.jsx';
import { CHECK_ITEMS } from '../data/checkItems.js';
import { tap } from '../platform/haptics.js';
import { t } from '../i18n.js';

const VIEWS = [
  { value: 'list', label: t('13곳 점검표') },
  { value: 'mirror', label: t('양면거울 테스트') },
];

export default function ChecklistScreen({ checklist }) {
  const [view, setView] = useState('list');
  return (
    <div className="flex h-full animate-screen flex-col">
      <div className="z-10 border-b border-white/8 px-4 pt-(--sat) pb-3">
        <ScreenTitle title={t('점검표')} sub={t('숙소와 화장실에서 눈으로 놓치기 쉬운 곳')} />
        <div className="mt-3">
          <Segmented label={t('보기 전환')} options={VIEWS} value={view} onChange={setView} />
        </div>
        {view === 'list' && <Progress {...checklist} />}
      </div>
      <div key={view} className="min-h-0 flex-1">
        <ScrollScreen>{view === 'list' ? <List {...checklist} /> : <MirrorGuide />}</ScrollScreen>
      </div>
    </div>
  );
}

function Progress({ count, total, ratio, hints, resetAll }) {
  const [asking, setAsking] = useState(false);
  const empty = ratio === 0 && hints.length === 0;
  return (
    <div className="mt-3">
      <div className="mb-1.5 flex min-h-11 items-center justify-between gap-3 text-[15px]">
        <p className="font-semibold text-slate-200 tabular-nums">
          {count === total ? t('13곳을 모두 확인했어요') : t('{total}곳 중 {n}곳 확인', { total, n: count })}
        </p>
        <button
          type="button"
          disabled={empty}
          aria-expanded={asking}
          onClick={() => {
            tap();
            setAsking(!asking);
          }}
          className="press flex min-h-11 shrink-0 items-center disabled:opacity-40"
        >
          <span className="flex h-8 items-center gap-1.5 rounded-full border border-white/16 bg-white/8 px-3 text-[14px] font-semibold text-slate-100">
            <RotateCcw size={14} /> {t('초기화')}
          </span>
        </button>
      </div>
      <ProgressBar value={count} total={total} />
      <div className="fold" data-open={asking && !empty} inert={!asking || empty}>
        <div className="overflow-hidden">
          <div className="mt-3 rounded-2xl border border-white/12 bg-white/6 p-3.5">
            <p className="text-[15px] leading-snug text-slate-100">{t('새 숙소에서 다시 시작할까요? 1~3단계 기록을 모두 지웁니다.')}</p>
            <div className="mt-3 flex gap-2.5">
              <button type="button" onClick={() => setAsking(false)} className="press min-h-11 flex-1 rounded-xl border border-white/14 text-[15px] font-semibold text-white">
                {t('취소')}
              </button>
              <button
                type="button"
                onClick={() => {
                  tap();
                  resetAll();
                  setAsking(false);
                }}
                className="press min-h-11 flex-1 rounded-xl bg-mint text-[15px] font-bold text-ink"
              >
                {t('모두 초기화')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// 많이 살펴볼수록 침실 → 전원 꽂힌 물건 → 욕실 순서로 팁이 바뀐다.
const expertTip = (n, total) =>
  n === total
    ? t('다 보셨어요. 신경 쓰이는 물건은 방향을 돌려 두세요. 화재감지기는 가리면 안 됩니다.')
    : n >= 9
      ? t('욕실에서는 변기와 샤워기를 바라보는 물건부터 보세요.')
      : n >= 4
        ? t('늘 전원이 꽂혀 있는 물건은 앞면 구멍을 한 번 더 비춰 보세요.')
        : t('침대에 누웠을 때 시선이 닿는 곳부터 보세요.');

function List({ done, toggle, total }) {
  const [open, setOpen] = useState(CHECK_ITEMS[0].id);

  // 글씨·카드 쪽은 설명 펼치기, 오른쪽 동그라미 쪽은 체크. 서로 건드리지 않는다.
  const unfold = (id) => {
    tap();
    setOpen(open === id ? null : id);
  };

  return (
    <>
      <div className="pt-3">
        <ExpertTip>{expertTip(done.length, total)}</ExpertTip>
      </div>
      <ul className="space-y-2.5 pt-3">
        {CHECK_ITEMS.map(({ id, name, icon: Icon, tip }) => {
          const isDone = done.includes(id);
          const isOpen = open === id;
          return (
            <li key={id} className={`glass rounded-2xl transition-colors duration-300 ${isDone ? 'border-mint/45! bg-mint/12!' : ''}`}>
              <div className="flex items-stretch">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`tip-${id}`}
                  onClick={() => unfold(id)}
                  className="flex min-h-18 min-w-0 flex-1 items-center gap-3.5 rounded-2xl pl-3 text-left"
                >
                  <span
                    className={`grid size-11 shrink-0 place-items-center rounded-xl transition-colors duration-300 ${isDone ? 'bg-mint/25 text-mint-soft' : 'bg-white/8 text-slate-200'}`}
                  >
                    <Icon size={23} strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0 flex-1 text-[17px] font-bold text-white">{name}</span>
                  <ChevronDown size={19} className={`mr-3 shrink-0 text-slate-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  aria-label={t('{name} 확인 완료', { name })}
                  onClick={() => {
                    tap();
                    toggle(id);
                  }}
                  className="group grid w-18 shrink-0 place-items-center border-l border-white/10"
                >
                  <span
                    className={`grid size-9 place-items-center rounded-full border-2 transition duration-200 group-active:scale-90 ${isDone ? 'border-mint bg-mint text-ink' : 'border-slate-500'}`}
                  >
                    {isDone && <Check size={21} strokeWidth={3.4} className="animate-pop" />}
                  </span>
                </button>
              </div>
              <div id={`tip-${id}`} className="fold" data-open={isOpen} inert={!isOpen}>
                <div className="overflow-hidden">
                  <p onClick={() => unfold(id)} className="cursor-pointer px-4 pb-4 text-[15px] leading-relaxed text-slate-200">
                    {tip}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <SuspectGuide className="mt-5" />
    </>
  );
}
