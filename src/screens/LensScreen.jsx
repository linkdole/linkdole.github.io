import { useEffect, useRef, useState } from 'react';
import { Camera, Flashlight, FlashlightOff, Info, LoaderCircle, Power, Zap, ZoomIn } from 'lucide-react';
import DarkRoomDemo from '../components/DarkRoomDemo.jsx';
import { Segmented } from '../components/ui.jsx';
import { useCamera } from '../hooks/useCamera.js';
import { tap } from '../platform/haptics.js';
import { t } from '../i18n.js';
import { STORE } from '../platform/runtime.js';

const FILTERS = [
  { value: 'none', label: t('원본'), dot: '#f8fafc' },
  { value: 'red', label: t('레드'), dot: '#ef4444' },
  { value: 'green', label: t('그린'), dot: '#22c55e' },
];
// 색을 곱해 한 가지 색 밝기만 남긴다. 아이폰에서 영상에 SVG 필터가 잘 먹지 않아 겹침 방식을 쓴다.
const TINT = { red: '#ff1414', green: '#14ff3c' };
const ERRORS = {
  denied: STORE
    ? t('카메라 권한이 꺼져 있어요. 휴대폰 설정에서 이 앱의 카메라를 허용한 뒤 다시 눌러 주세요.')
    : t('카메라 권한이 꺼져 있어요. 휴대폰 설정에서 이 앱(또는 브라우저)의 카메라를 허용한 뒤 다시 눌러 주세요.'),
  missing: t('사용할 수 있는 카메라를 찾지 못했어요. 휴대폰에서 열어 주세요.'),
  busy: t('다른 앱이 카메라를 쓰고 있어요. 그 앱을 닫고 다시 눌러 주세요.'),
  unsupported: STORE
    ? t('카메라를 열지 못했어요. 지금 보이는 것은 예시 장면입니다. 앱을 닫았다가 다시 열어 주세요.')
    : t('이 화면에서는 카메라를 열 수 없어요. 지금 보이는 것은 예시 장면이고, 휴대폰 브라우저나 앱에서 열면 실제 카메라가 켜집니다.'),
};

const SEEN_MS = 5000; // 카메라를 이만큼은 켜 두어야 '살펴봄'으로 친다

export default function LensScreen({ onSeen }) {
  const cam = useCamera();
  const [filter, setFilter] = useState('none');
  const [zoom, setZoom] = useState(1);
  const [note, setNote] = useState(null);
  const noteTimer = useRef();
  const live = cam.status === 'live';

  useEffect(() => {
    if (!live) return;
    const id = setTimeout(onSeen, SEEN_MS);
    return () => clearTimeout(id);
  }, [live, onSeen]);

  const say = (text) => {
    setNote(text);
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(null), 4200);
  };
  useEffect(() => () => clearTimeout(noteTimer.current), []);

  const chooseLight = (mode) => {
    tap();
    if (!live) return say(t('먼저 카메라를 켜 주세요. 플래시는 카메라와 함께 작동합니다.'));
    if (!cam.torchReady)
      return say(
        STORE
          ? t('이 휴대폰에서는 앱이 플래시를 켤 수 없어요. 손전등이 있다면 카메라 렌즈 옆에 나란히 대고 비춰 주세요.')
          : t('이 기기의 브라우저는 플래시 조절을 지원하지 않아요. 손전등이 있다면 카메라 렌즈 옆에 나란히 대고 비춰 주세요.'),
      );
    const next = cam.light === mode ? 'off' : mode;
    cam.setLight(next);
    if (next === 'blink') say(t('천천히 깜빡이며 비춥니다. 빛에 예민한 분은 켜지 마세요.'));
  };

  return (
    <div className="flex h-full animate-screen flex-col">
      <div className="relative isolate min-h-0 flex-1 overflow-hidden bg-black">
        <div className="absolute inset-0 transition-transform duration-300" style={{ transform: `scale(${zoom})` }}>
          {!live && <DarkRoomDemo showLabels={cam.status !== 'starting'} />}
          <video
            ref={cam.videoRef}
            playsInline
            muted
            className={`absolute inset-0 size-full object-cover ${live ? '' : 'invisible'}`}
            style={{ filter: filter === 'none' ? 'none' : 'contrast(1.3) brightness(1.15)' }}
          />
        </div>
        {filter !== 'none' && <div className="pointer-events-none absolute inset-0 mix-blend-multiply" style={{ background: TINT[filter] }} />}

        <div className="absolute inset-x-3 top-[calc(var(--sat)+12px)]">
          <h1 className="sr-only">{t('렌즈 찾기')}</h1>
          <p className="glass-dark flex items-start gap-2.5 rounded-2xl px-4 py-3 text-[15px] leading-snug font-medium text-white">
            <Info size={18} className="mt-0.5 shrink-0 text-mint-soft" />
            {t('어두운 곳에서 나사·거울 말고, 작은 구멍 속 반짝임만 확인하세요.')}
          </p>
        </div>

        <div className="absolute inset-x-3 bottom-3 flex flex-col items-center gap-3" aria-live="polite">
          {note && <p className="glass-dark animate-pop rounded-2xl px-4 py-3 text-[15px] leading-snug text-white">{note}</p>}
          {!live && !note && (
            <>
              {cam.status === 'error' && <p className="glass-dark rounded-2xl px-4 py-3 text-[15px] leading-snug text-white">{ERRORS[cam.error]}</p>}
              <button
                type="button"
                disabled={cam.status === 'starting'}
                onClick={() => {
                  tap();
                  cam.start();
                }}
                className="btn-3d mb-1 flex min-h-14 items-center gap-2.5 rounded-2xl px-7 text-[17px] font-extrabold text-[#04261b]"
              >
                {cam.status === 'starting' ? <LoaderCircle size={21} className="animate-spin" /> : <Camera size={21} strokeWidth={2.4} />}
                {cam.status === 'starting' ? t('카메라 여는 중') : cam.status === 'error' ? t('카메라 다시 켜기') : t('카메라 켜기')}
              </button>
              <p className="text-[13px] text-slate-200 [text-shadow:0_1px_3px_#000]">
                {t('지금은 예시 장면입니다. 영상은 저장하거나 전송하지 않습니다.')}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="space-y-3 border-t border-white/10 bg-ink px-4 pt-3 pb-3">
        <Segmented label={t('화면 필터')} options={FILTERS} value={filter} onChange={setFilter} />
        <div className="grid grid-cols-4 gap-2">
          <Tool
            on={cam.light === 'on'}
            dim={!cam.torchReady}
            icon={cam.light === 'on' ? Flashlight : FlashlightOff}
            label={t('플래시')}
            onClick={() => chooseLight('on')}
          />
          <Tool on={cam.light === 'blink'} dim={!cam.torchReady} icon={Zap} label={t('깜빡임')} onClick={() => chooseLight('blink')} />
          <Tool
            on={zoom > 1}
            icon={ZoomIn}
            label={t('확대 {n}배', { n: zoom })}
            toggle={false}
            onClick={() => {
              tap();
              setZoom((z) => (z === 3 ? 1 : z + 1));
            }}
          />
          <Tool
            dim={!live}
            icon={Power}
            label={t('끄기')}
            toggle={false}
            disabled={!live}
            onClick={() => {
              tap();
              cam.stop();
            }}
          />
        </div>
      </div>
    </div>
  );
}

function Tool({ icon: Icon, label, on = false, dim, toggle = true, ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={toggle ? on : undefined}
      {...rest}
      className={`press flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border text-[13px] font-semibold ${
        on
          ? 'border-amber-300/50 bg-amber-400/18 text-amber-200'
          : dim
            ? 'border-white/8 bg-white/4 text-slate-400'
            : 'border-white/12 bg-white/8 text-slate-100'
      }`}
    >
      <Icon size={22} />
      {label}
    </button>
  );
}
