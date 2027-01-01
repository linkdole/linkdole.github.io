import { useState } from 'react';
import { Bluetooth, Check, ChevronRight, CircleCheck, LoaderCircle, Radar, Wifi } from 'lucide-react';
import ExpertTip from '../components/ExpertTip.jsx';
import { ScreenTitle, ScrollScreen } from '../components/ui.jsx';
import { classifyName, NAME_HINTS } from '../data/deviceNames.js';
import { t } from '../i18n.js';
import { tap } from '../platform/haptics.js';
import { canScan, scanKinds, scanNearby } from '../platform/nearbyScan.js';

const CHECKS = [
  { id: 'wifi', icon: Wifi, name: t('Wi-Fi 목록 살펴보기'), how: t('휴대폰 설정 → Wi-Fi를 열고 주변 이름을 훑어보세요.') },
  { id: 'bluetooth', icon: Bluetooth, name: t('블루투스 목록 살펴보기'), how: t('휴대폰 설정 → 블루투스를 열고 처음 보는 기기를 찾아보세요.') },
];

export default function NetworkScreen({ progress, onNext }) {
  const { net, hints, steps, toggleNet, toggleHint, finishNet } = progress;
  const picked = NAME_HINTS.filter((h) => hints.includes(h.id));
  const strong = picked.some((h) => h.group === 'camera');
  const [found, setFound] = useState(null); // 읽어 온 이름 중 'camera' | 'smart' | null

  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1">
        <ScrollScreen className="pb-20">
          <ScreenTitle title={t('Wi-Fi 확인')} sub={t('주변 신호 이름에서 낯선 기기를 찾아봅니다.')} />
          <div className="mt-4">
            <ExpertTip>{t('방에 들어오면 신호 이름부터 훑어보세요. 뜻밖의 힌트가 되기도 합니다.')}</ExpertTip>
          </div>

          {canScan() && <NearbyScan found={found} onFound={setFound} />}

          <ul className="mt-4 space-y-2.5">
            {CHECKS.map(({ id, icon: Icon, name, how }) => {
              const on = net.includes(id);
              return (
                <li key={id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => {
                      tap();
                      toggleNet(id);
                    }}
                    className={`glass press flex w-full items-center gap-3.5 rounded-2xl p-3 text-left ${on ? 'border-mint/45! bg-mint/12!' : ''}`}
                  >
                    <span
                      className={`grid size-11 shrink-0 place-items-center rounded-xl ${on ? 'bg-mint/25 text-mint-soft' : 'bg-sky-400/15 text-sky-300'}`}
                    >
                      <Icon size={23} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-bold text-white">{name}</span>
                      <span className="mt-0.5 block text-[14px] leading-snug whitespace-pre-line text-slate-300">{how}</span>
                    </span>
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-full border-2 transition-colors ${on ? 'border-mint bg-mint text-ink' : 'border-slate-500'}`}
                    >
                      {on && <Check size={19} strokeWidth={3.4} className="animate-pop" />}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <section className="glass mt-4 rounded-2xl p-4">
            <h2 className="text-[17px] font-bold text-white">{t('이런 이름이 보였나요?')}</h2>
            <p className="mt-1 text-[14px] text-slate-300">{t('목록에서 본 이름을 눌러 보세요.')}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {NAME_HINTS.map((h) => {
                const on = hints.includes(h.id);
                return (
                  <button
                    key={h.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      tap();
                      toggleHint(h.id);
                    }}
                    className={`press min-h-11 rounded-xl border px-3.5 text-[15px] font-semibold ${
                      on ? 'border-warn/60 bg-warn/20 text-amber-200' : 'border-white/14 bg-white/6 text-slate-100'
                    }`}
                  >
                    {h.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-slate-300">
              {t('그 외 CAM-, IPC-, GW_, ESP_ 등으로 시작하는 낯선 영문+숫자 조합도 주의하세요.')}
            </p>
            <div className="fold" data-open={picked.length > 0} role="status">
              <div className="overflow-hidden">{picked.length > 0 && <NameAdvice strong={strong} />}</div>
            </div>
          </section>

          <p className="mt-4 px-1 text-[14px] leading-relaxed text-slate-300">
            {t(
              '이름은 바꾸거나 숨길 수 있고, 메모리카드에만 녹화하는 카메라는 목록에 나오지 않습니다. 이상한 이름이 없어도 다음 단계를 꼭 이어서 해 주세요.',
            )}
          </p>
        </ScrollScreen>
      </div>

      {/* 화면 크기와 상관없이 버튼이 잘리지 않도록 스크롤 밖, 탭 바 바로 위에 둔다. */}
      <div role="status" className="border-t border-white/8 bg-[#0d1528] px-4 pt-3 pb-4">
        {steps.net ? (
          <button
            type="button"
            onClick={() => {
              tap();
              onNext();
            }}
            className="press flex min-h-15 w-full animate-pop items-center justify-center gap-2 rounded-2xl border border-mint/45 bg-mint/15 text-[17px] font-bold text-mint-soft"
          >
            <CircleCheck size={21} /> {t('1단계 완료 · 렌즈 찾기로')} <ChevronRight size={19} strokeWidth={2.6} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              tap();
              finishNet();
            }}
            className="btn-3d flex min-h-15 w-full items-center justify-center gap-2 rounded-2xl text-[17px] font-extrabold text-[#04261b]"
          >
            <Check size={21} strokeWidth={3} />
            {picked.length || found ? t('이름 확인함 (1단계 완료)') : t('특이사항 없음 (1단계 완료)')}
          </button>
        )}
      </div>
    </div>
  );
}

function NameAdvice({ strong }) {
  return (
    <div className="mt-3 rounded-xl border border-warn/30 bg-warn/10 p-3.5 text-[15px] leading-relaxed text-slate-100">
      <p className="font-bold text-amber-200">{strong ? t('카메라에 자주 붙는 이름이에요.') : t('스마트 전구나 콘센트도 같은 이름을 씁니다.')}</p>
      <p className="mt-1">
        {strong
          ? t('옆방이나 현관 CCTV일 수도 있습니다. 숙소에 카메라가 어디 있는지 물어보고, 다음 단계에서 렌즈 반사를 꼼꼼히 확인하세요.')
          : t('이 이름만으로 카메라라고 보기는 어렵습니다. 방 안에 스마트 가전이 있는지 먼저 살펴보세요.')}
      </p>
    </div>
  );
}

const SCAN_ERRORS = {
  'wifi:DENIED': t('Wi-Fi 이름을 읽으려면 휴대폰 설정에서 이 앱의 위치 권한(정확한 위치)을 허용해 주세요.'),
  'wifi:LOCATION_OFF': t('휴대폰의 위치 기능이 꺼져 있어 Wi-Fi 이름을 읽지 못했어요. 위치를 켠 뒤 다시 눌러 주세요.'),
  'wifi:WIFI_OFF': t('Wi-Fi가 꺼져 있어요. 켠 뒤 다시 눌러 주세요.'),
  'bluetooth:DENIED': t('블루투스 권한이 꺼져 있어요. 휴대폰 설정에서 허용한 뒤 다시 눌러 주세요.'),
  'bluetooth:LOCATION_OFF': t('휴대폰의 위치 기능이 꺼져 있어 블루투스 이름을 읽지 못했어요. 위치를 켠 뒤 다시 눌러 주세요.'),
  'bluetooth:BLUETOOTH_OFF': t('블루투스가 꺼져 있어요. 켠 뒤 다시 눌러 주세요.'),
};
const SCAN_FAILED = {
  wifi: t('Wi-Fi 이름을 읽지 못했어요. 아래 방법으로 직접 살펴보세요.'),
  bluetooth: t('블루투스 이름을 읽지 못했어요. 아래 방법으로 직접 살펴보세요.'),
};

/** 앱에서 스캔 기능이 등록됐을 때만 나온다. (platform/nearbyScan.js) */
function NearbyScan({ found, onFound }) {
  const [state, setState] = useState({ status: 'idle', items: [], errors: [] });
  const run = async () => {
    tap();
    setState({ status: 'busy', items: [], errors: [] });
    const result = await scanNearby();
    const groups = result.items.map((d) => classifyName(d.name));
    onFound(['camera', 'smart'].find((g) => groups.includes(g)) ?? null);
    setState({ status: 'done', ...result });
  };
  const busy = state.status === 'busy';
  const both = scanKinds().includes('wifi');
  return (
    <section className="glass mt-4 rounded-2xl p-3">
      <button
        type="button"
        disabled={busy}
        onClick={run}
        className="press flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-sky-400/20 text-[16px] font-bold text-sky-100"
      >
        {busy ? <LoaderCircle size={20} className="animate-spin" /> : <Radar size={20} />}
        {busy ? t('읽는 중') : both ? t('주변 이름 읽어 오기') : t('주변 블루투스 이름 읽어 오기')}
      </button>
      <p className="px-1 pt-2.5 text-[13px] leading-relaxed text-slate-300">
        {both
          ? t('Wi-Fi 이름을 읽으려면 안드로이드 규칙상 위치 권한이 필요합니다. 위치와 이름은 저장하거나 보내지 않습니다.')
          : t('아이폰에서는 앱이 Wi-Fi 목록을 볼 수 없습니다. Wi-Fi는 아래 방법으로 직접 봐 주세요. 읽은 이름은 저장하거나 보내지 않습니다.')}
      </p>
      <div role="status">
        {state.errors.map(({ kind, code }) => (
          <p key={kind} className="px-1 pt-3 text-[14px] leading-relaxed text-amber-100">
            {SCAN_ERRORS[`${kind}:${code}`] ?? SCAN_FAILED[kind]}
          </p>
        ))}
        {state.status === 'done' && !state.items.length && state.errors.length < scanKinds().length && (
          <p className="px-1 pt-3 text-[14px] text-slate-200">{t('읽어 온 이름이 없습니다. 이름을 숨긴 기기는 나오지 않습니다.')}</p>
        )}
        {state.items.length > 0 && (
          <ul className="mt-2 divide-y divide-white/8">
            {state.items.map((d, i) => {
              const hit = classifyName(d.name);
              const Icon = d.kind === 'wifi' ? Wifi : Bluetooth;
              return (
                <li key={i} className="flex min-h-11 items-center gap-2.5 px-1 text-[15px]">
                  <Icon size={17} className="shrink-0 text-slate-400" />
                  <span className="min-w-0 flex-1 truncate text-white">{d.name}</span>
                  {hit && (
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-bold ${hit === 'camera' ? 'bg-warn/20 text-amber-200' : 'bg-white/10 text-slate-200'}`}
                    >
                      {hit === 'camera' ? t('카메라 이름') : t('스마트 기기')}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {state.status === 'done' && found && <NameAdvice strong={found === 'camera'} />}
      </div>
    </section>
  );
}
