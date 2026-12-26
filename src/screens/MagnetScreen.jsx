import { useCallback, useRef } from 'react';
import { ChevronLeft, Crosshair, Hand, Pause, Play, TriangleAlert } from 'lucide-react';
import MagnetDemoScene, { fieldAt } from '../components/MagnetDemoScene.jsx';
import { ScreenTitle, ScrollScreen } from '../components/ui.jsx';
import { DANGER_DELTA, HISTORY, useMagnetometer, WARN_DELTA } from '../hooks/useMagnetometer.js';
import { tap } from '../platform/haptics.js';
import { lang, t } from '../i18n.js';

const space = lang === 'ja' ? '' : ' ';

const LEVELS = [
  { color: '#10b981', text: t('평소 수준') },
  { color: '#f59e0b', text: t('수치가 올랐어요') },
  { color: '#ef4444', text: t('크게 올랐어요') },
];

export default function MagnetScreen({ onBack }) {
  const pos = useRef(0.16);
  const demoField = useCallback(() => fieldAt(pos.current), []);
  const m = useMagnetometer(demoField);
  const ready = m.base != null;
  const { color, text } = LEVELS[m.level];
  const status = m.mode === 'checking' ? t('센서 확인 중') : !ready ? t('기준 잡는 중, 그대로 두세요') : m.paused ? t('잠시 멈춤') : text;

  return (
    <div className="relative h-full">
      <ScrollScreen>
        <button type="button" onClick={onBack} className="press -ml-2 flex min-h-11 items-center gap-0.5 pt-1 pr-3 text-[15px] font-semibold text-slate-300">
          <ChevronLeft size={20} /> {t('홈')}
        </button>
        <section role="note" className="mb-1 flex gap-3 rounded-2xl border-2 border-warn/60 bg-warn/15 p-4">
          <TriangleAlert size={24} className="mt-0.5 shrink-0 text-amber-300" />
          <p className="text-[16px] leading-relaxed font-semibold text-amber-50">
            {t('중요: 카메라는 자성이 약해 이 기능으로 직접 찾을 수 없습니다. 벽 속 배선·가전제품의 반응만 참고하는 보조 도구이며, 안 울려도 안전을 보장하지 않습니다.')}
          </p>
        </section>
        <ScreenTitle
          title={t('전자기기 미세 반응')}
          sub={t('폰을 물건 가까이 천천히 움직여 보세요.')}
          right={
            m.mode === 'demo' && <span className="shrink-0 rounded-full border border-sky-300/40 bg-sky-400/15 px-3 py-1 text-[13px] font-bold text-sky-200">{t('체험 모드')}</span>
          }
        />

        {m.mode === 'demo' && (
          <section className="mt-4">
            <MagnetDemoScene posRef={pos} />
            <p className="mt-2 flex items-start gap-2 text-[14px] leading-snug text-slate-300">
              <Hand size={17} className="mt-px shrink-0 text-sky-300" />
              <span>
                {t('그림 속 폰을 좌우로 끌어 보세요. 이 환경은 자기장 센서를 쓸 수 없어')}{space}
                <b className="text-white">{t('아래 수치는 실제 측정값이 아닙니다.')}</b>{space}
                {t('센서를 연결한 앱에서는 실제로 측정합니다.')}
              </span>
            </p>
          </section>
        )}

        <section className="glass mt-4 rounded-2xl px-4 pt-4 pb-3">
          <Gauge value={m.value} color={color} status={status} />
          <Graph history={m.history} base={m.base ?? 0} color={color} />
          <dl className="mt-3 grid grid-cols-3 divide-x divide-white/10 text-center">
            <Stat label={t('기준값')} value={ready ? m.base : null} />
            <Stat label={t('변화량')} value={ready ? m.value - m.base : null} sign color={m.level ? color : undefined} />
            <Stat label={t('최고값')} value={ready ? m.peak : null} />
          </dl>
        </section>

        <div className="mt-3 flex gap-2.5">
          <button
            type="button"
            onClick={() => {
              tap();
              m.calibrate();
            }}
            className="press flex min-h-13 flex-1 items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/8 text-[16px] font-bold text-white"
          >
            <Crosshair size={19} /> {t('기준 다시 잡기')}
          </button>
          <button
            type="button"
            onClick={() => {
              tap();
              m.setPaused(!m.paused);
            }}
            className="press flex min-h-13 items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/8 px-5 text-[16px] font-bold text-white"
          >
            {m.paused ? <Play size={19} /> : <Pause size={19} />}
            {m.paused ? t('계속') : t('멈춤')}
          </button>
        </div>

        <p className="mt-4 text-[14px] leading-relaxed text-slate-300">
          {t('폰 방향을 돌리지 말고 그대로 옮기세요. 자석, 스피커, 철제 가구에도 반응합니다. 수치가 올라도 카메라가 있다는 뜻은 아닙니다.')}
        </p>
      </ScrollScreen>

      <div
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        style={{ opacity: m.level && !m.paused ? 1 : 0, boxShadow: `inset 0 0 0 4px ${color}, inset 0 0 46px ${color}88` }}
      />
      <p className="sr-only" role="status">
        {m.level > 0 && !m.paused ? text : ''}
      </p>
    </div>
  );
}

const GAUGE_MAX = 250;
const ARC = 'M 34.500 145.500 A 78 78 0 1 1 145.500 145.500'; // 270도
function Gauge({ value, color, status }) {
  const ratio = Math.min(1, value / GAUGE_MAX);
  return (
    <div className="relative mx-auto w-full max-w-52">
      <svg viewBox="0 0 180 156" className="block w-full" aria-hidden="true">
        <path d={ARC} fill="none" stroke="#ffffff14" strokeWidth="13" strokeLinecap="round" />
        <path
          d={ARC}
          pathLength="100"
          fill="none"
          stroke={color}
          strokeWidth="13"
          strokeLinecap="round"
          strokeDasharray="100 200"
          strokeDashoffset={100 - ratio * 100}
          style={{ transition: 'stroke-dashoffset .22s linear, stroke .3s', filter: `drop-shadow(0 0 7px ${color}99)` }}
        />
      </svg>
      <div className="absolute inset-x-0 top-[31%] text-center">
        <p className="text-[46px] leading-none font-extrabold text-white tabular-nums">{Math.round(value)}</p>
        <p className="mt-1 text-[15px] font-semibold text-slate-300">µT</p>
      </div>
      <p className="mt-0.5 text-center text-[16px] font-bold transition-colors" style={{ color }}>
        {status}
      </p>
    </div>
  );
}

function Graph({ history, base, color }) {
  const W = 320;
  const H = 84;
  const top = Math.max(base + DANGER_DELTA + 15, ...history) + 5;
  const bottom = Math.min(base - 20, ...history);
  const y = (v) => H - ((v - bottom) / (top - bottom)) * H;
  const pts = history.map((v, i) => `${((i + HISTORY - history.length) / (HISTORY - 1)) * W},${y(v).toFixed(1)}`);
  return (
    <div className="mt-3">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-21 w-full overflow-visible" role="img" aria-label={t('최근 9초 동안의 자기장 변화')}>
        {base > 0 &&
          [
            [WARN_DELTA, '#f59e0b'],
            [DANGER_DELTA, '#ef4444'],
          ].map(([d, c]) => <line key={d} x1="0" x2={W} y1={y(base + d)} y2={y(base + d)} stroke={c} strokeOpacity=".5" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />)}
        {pts.length > 1 && (
          <>
            <polygon points={`${pts[0].split(',')[0]},${H} ${pts.join(' ')} ${W},${H}`} fill={color} opacity=".14" />
            <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="2.500" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </>
        )}
      </svg>
      <p className="mt-1.5 flex justify-between text-[13px] text-slate-400">
        <span>{t('9초 전')}</span>
        <span>{t('점선: 주의 +{a} · 경고 +{b}', { a: WARN_DELTA, b: DANGER_DELTA })}</span>
        <span>{t('지금')}</span>
      </p>
    </div>
  );
}

function Stat({ label, value, sign, color }) {
  const n = value == null ? '–' : Math.round(value) || 0;
  return (
    <div>
      <dt className="text-[13px] text-slate-400">{label}</dt>
      <dd className="text-[18px] font-bold text-white tabular-nums" style={{ color }}>
        {sign && n > 0 ? '+' : ''}
        {n}
      </dd>
    </div>
  );
}
