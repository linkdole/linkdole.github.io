import { House, ListChecks, ScanEye, Wifi } from 'lucide-react';
import { tap } from '../platform/haptics.js';
import { t } from '../i18n.js';

export const TABS = [
  { id: 'home', label: t('홈'), icon: House },
  { id: 'net', label: t('Wi-Fi 확인'), icon: Wifi },
  { id: 'lens', label: t('렌즈 찾기'), icon: ScanEye },
  { id: 'list', label: t('점검표'), icon: ListChecks },
];

export default function TabBar({ tab, onChange }) {
  // 보조도구처럼 탭에 없는 화면은 홈에 속한 것으로 표시한다.
  const index = Math.max(0, TABS.findIndex((x) => x.id === tab));
  return (
    <nav
      aria-label={t('주요 메뉴')}
      className="relative z-30 border-t border-white/10 bg-[#0e1629]/95 px-2 pt-1.5 pb-[max(var(--sab),8px)] backdrop-blur-xl"
    >
      <div className="relative flex">
        <div
          className="absolute top-0 left-0 flex w-1/4 justify-center transition-transform duration-350 ease-spring"
          style={{ transform: `translateX(${index * 100}%)` }}
        >
          <span className="h-8 w-15 rounded-full bg-mint/18" />
        </div>
        {TABS.map(({ id, label, icon: Icon }, i) => {
          const on = i === index;
          return (
            <button
              key={id}
              type="button"
              aria-current={on ? 'page' : undefined}
              onClick={() => {
                tap();
                onChange(id);
              }}
              className={`relative flex min-h-13 flex-1 flex-col items-center gap-1 pt-1 text-[13px] font-semibold transition-colors ${
                on ? 'text-mint-soft' : 'text-slate-400'
              }`}
            >
              <Icon size={24} strokeWidth={on ? 2.4 : 2} className={`transition-transform duration-300 ease-spring ${on ? 'scale-108' : ''}`} />
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
