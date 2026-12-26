import { useCallback, useState } from 'react';
import { Check, ChevronRight, Languages, ListChecks, Magnet, Play, ScanEye, ShieldCheck, TriangleAlert, Wifi } from 'lucide-react';
import ExpertFrame from '../components/ExpertFrame.jsx';
import PrivacySheet from '../components/PrivacySheet.jsx';
import SuspectSheet from '../components/SuspectSheet.jsx';
import { ProgressBar, ScrollScreen } from '../components/ui.jsx';
import { tap } from '../platform/haptics.js';
import { APP_VERSION, STORE } from '../platform/runtime.js';
import { lang, otherLang, t } from '../i18n.js';

const STEPS = [
  { tab: 'net', name: t('Wi-Fi 확인'), desc: t('신호 이름'), icon: Wifi, tone: 'bg-sky-400/15 text-sky-300' },
  { tab: 'lens', name: t('렌즈 찾기'), desc: t('빛 반사 확인'), icon: ScanEye, tone: 'bg-amber-400/15 text-amber-300' },
  { tab: 'list', name: t('13곳 점검'), desc: null, icon: ListChecks, tone: 'bg-emerald-400/15 text-emerald-300' },
];

export default function HomeScreen({ progress, onStart, onOpen }) {
  const [helpOpen, setHelpOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const closePrivacy = useCallback(() => setPrivacyOpen(false), []);
  const closeHelp = useCallback(() => setHelpOpen(false), []);
  const { count, total, steps, stepsDone, ratio } = progress;
  const bubble =
    ratio === 0
      ? t('불을 끄고 딱 3분만 저와 함께 점검해 보세요.')
      : stepsDone < 3
        ? t('잘하고 계세요. {n}단계만 더 해 볼까요?', { n: 3 - stepsDone })
        : t('3단계를 모두 마치셨네요. 꼼꼼하셨어요.');

  return (
    <>
      <ScrollScreen>
        <div className="flex min-h-full flex-col">
          <header className="flex items-center gap-2 pt-1.5 pb-1.5">
            <ShieldCheck size={24} className="text-mint" strokeWidth={2.4} />
            <h1 className="text-[20px] font-bold tracking-tight text-white">{t('안심체크 3분')}</h1>
            <a
              href={otherLang.href}
              lang={otherLang.code}
              className="press -mr-2 ml-auto flex min-h-11 items-center gap-1.5 px-2 text-[14px] font-semibold text-slate-300"
            >
              <Languages size={17} /> {otherLang.label}
            </a>
          </header>

          <section className="glass rounded-2xl p-3">
            <div className="flex items-stretch gap-3">
              <ExpertFrame className="aspect-[26/27] w-[54%] shrink-0" />
              <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
                <p
                  className={`relative animate-pop rounded-2xl bg-white px-3.5 py-3 leading-snug font-bold whitespace-pre-line text-slate-900 shadow-card ${lang === 'ja' ? 'text-[15px]' : 'text-[16px]'}`}
                >
                  <span className="absolute top-9 -left-1.5 size-4 rotate-45 rounded-[3px] bg-white" />
                  <span className="relative">{bubble}</span>
                </p>
                <div className="pl-1">
                  <p className="text-[14px] text-slate-300">{t('오늘 마친 단계')}</p>
                  <p className="text-[34px] leading-none font-extrabold text-white tabular-nums">
                    <span key={stepsDone} className="inline-block animate-pop">
                      {stepsDone}
                    </span>
                    <span className="text-[20px] font-semibold text-slate-400">/3</span>
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-3">
              <ProgressBar value={Math.round(ratio * 100)} total={100} />
            </div>
          </section>

          <button
            type="button"
            onClick={() => {
              tap();
              onStart();
            }}
            className="btn-3d mt-4 flex min-h-16 w-full shrink-0 items-center justify-center gap-2.5 rounded-2xl text-[19px] font-extrabold tracking-tight text-[#04261b]"
          >
            <Play size={21} fill="currentColor" />
            {t('3분 빠른 점검 시작하기')}
          </button>

          <div className="mt-5 grid shrink-0 auto-rows-[minmax(122px,auto)] grid-cols-3 gap-2.5">
            {STEPS.map(({ tab, name, desc, icon: Icon, tone }, i) => {
              const done = steps[tab];
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    tap();
                    onOpen(tab);
                  }}
                  className={`glass press flex flex-col items-start rounded-2xl p-3 text-left ${done ? 'border-mint/45! bg-mint/12!' : ''}`}
                >
                  <span className="flex w-full items-start justify-between">
                    <span className={`grid size-11 place-items-center rounded-xl ${tone}`}>
                      <Icon size={24} strokeWidth={2.1} />
                    </span>
                    {done ? (
                      <span className="grid size-6 animate-pop place-items-center rounded-full bg-mint text-ink">
                        <Check size={15} strokeWidth={3.4} aria-label={t('마침')} />
                      </span>
                    ) : (
                      <span className="grid size-6 place-items-center rounded-full bg-white/10 text-[13px] font-bold text-slate-200">{i + 1}</span>
                    )}
                  </span>
                  <span className="mt-3 text-[13px] leading-tight font-bold text-white min-[360px]:text-[15px]">{name}</span>
                  <span className="mt-auto flex w-full items-center justify-between pt-1.5 text-[13px] text-slate-300 tabular-nums">
                    {desc ?? `${count}/${total}`}
                    <ChevronRight size={15} className="-mr-1 shrink-0 text-slate-500" />
                  </span>
                </button>
              );
            })}
          </div>

          <section className="mt-4">
            {!STORE && (
              <>
                <h2 className="px-1 text-[14px] font-semibold text-slate-400">{t('보조도구')}</h2>
                <button
                  type="button"
                  onClick={() => {
                    tap();
                    onOpen('magnet');
                  }}
                  className="press mt-1.5 flex min-h-13 w-full items-center gap-3 rounded-2xl border border-white/8 bg-white/3 px-3.5 text-left text-[15px] text-slate-300"
                >
                  <Magnet size={19} className="shrink-0 text-slate-400" />
                  <span className="flex-1">{t('전자기기 미세 반응 (참고용)')}</span>
                  <ChevronRight size={17} className="shrink-0 text-slate-500" />
                </button>
              </>
            )}
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                tap();
                setHelpOpen(true);
              }}
              className="press mt-2.5 flex min-h-16 w-full items-center gap-3 rounded-2xl border border-warn/35 bg-warn/10 px-3.5 text-left"
            >
              <TriangleAlert size={22} className="shrink-0 text-amber-300" />
              <span className="flex-1">
                <span className="block text-[16px] font-bold text-amber-100">{t('의심되는 것을 발견했다면?')}</span>
                <span className="block text-[13px] text-slate-300">{t('침착하게 따라 할 3가지')}</span>
              </span>
              <ChevronRight size={17} className="shrink-0 text-amber-200/70" />
            </button>
          </section>

          <p className="mt-auto pt-5 text-center text-[13px] text-balance leading-relaxed text-slate-400">
            {t('전문 장비가 아닌, 눈으로 놓치기 쉬운 곳을 함께 점검하는 보조 도구입니다.')}
          </p>
          <p className="flex items-center justify-center text-[13px] text-slate-400">
            <button type="button" onClick={() => setPrivacyOpen(true)} className="min-h-11 px-3 underline underline-offset-4">
              {t('개인정보 안내')}
            </button>
            <span className="text-[10px] text-slate-600">{APP_VERSION}</span>
          </p>
        </div>
      </ScrollScreen>
      {helpOpen && <SuspectSheet onClose={closeHelp} />}
      {privacyOpen && <PrivacySheet onClose={closePrivacy} />}
    </>
  );
}
