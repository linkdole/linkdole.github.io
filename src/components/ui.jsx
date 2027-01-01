import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { Emoji } from './Emoji.jsx';
import { useEffect, useState, useRef } from 'react';

export function Button({ tone = 'brand', className = '', ...props }) {
  const tones = {
    brand: 'bg-brand text-white',
    soft: 'bg-tint text-ink',
    plain: 'bg-card text-ink',
    danger: 'bg-danger text-white',
  };
  return (
    <button
      type="button"
      className={`flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-bold ${tones[tone]} ${className}`}
      {...props}
    />
  );
}

/** 지도 위 입체 단추의 바탕 그림 (public/btn, scripts/buttons.py) */
export const face3d = (name) => ({ backgroundImage: `url(./btn/${name}.webp)`, backgroundSize: '100% 100%' });
/** 그림 하나로 된 입체 단추 */
export function PicButton({ label, pic, active, className = '', ...props }) {
  return <button type="button" aria-label={label} title={label} style={face3d(pic)} className={`size-[49px] shrink-0 rounded-full short:size-[42px] transition-transform active:scale-90 ${active ? 'ring-[3px] ring-accent' : ''} ${className}`} {...props} />;
}

export function IconButton({ label, active, className = '', children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid size-11 shrink-0 place-items-center rounded-full ${active ? 'bg-accent text-ink' : 'bg-card text-ink'} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({ className = '', ...props }) {
  return <section className={`rounded-card bg-card p-4 ${className}`} {...props} />;
}

export function Label({ className = '', ...props }) {
  return <div className={`text-xs leading-4 font-semibold text-muted ${className}`} {...props} />;
}

export function TextField({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-muted">{label}</span>
      <input className="h-12 w-full rounded-card bg-paper px-4 text-base" autoComplete="off" {...props} />
    </label>
  );
}

export function Toggle({ label, hint, checked, onChange, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center gap-3 py-3 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        {hint && <span className="block text-[13px] leading-[18px] text-muted">{hint}</span>}
      </span>
      <span className={`relative h-8 w-[52px] shrink-0 rounded-full transition-colors ${checked ? 'bg-brand' : 'bg-line'}`}>
        <span className={`absolute top-1 left-1 size-6 rounded-full bg-white transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  );
}

/** 지금 눈에 보이는 영역. 아이폰은 키보드가 올라와도 화면 크기가 그대로라, 아래에 붙은 창이 키보드에 가려진다 */
export function useSeen() {
  const read = () => { const v = window.visualViewport; return v && v.scale < 1.05 ? { top: v.offsetTop, height: v.height } : null; };
  const [seen, setSeen] = useState(read);
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return undefined;
    const on = () => setSeen(read());
    v.addEventListener('resize', on);
    v.addEventListener('scroll', on);
    return () => { v.removeEventListener('resize', on); v.removeEventListener('scroll', on); };
  }, []);
  return seen;
}

/** 손잡이·제목 줄을 아래로 끌면 창을 닫는다. 한 손으로 쥐고도 ✕ 까지 가지 않게 */
function useDragDown(box, onClose) {
  const from = useRef(null);
  const move = (y, back) => { if (box.current) { box.current.style.transition = back ? 'transform 0.2s ease-out' : 'none'; box.current.style.transform = y ? `translateY(${y}px)` : ''; } };
  const end = (e) => {
    if (!from.current) return;
    const far = e.clientY - from.current.y;
    const quick = far > 30 && far / Math.max(1, e.timeStamp - from.current.t) > 0.5;
    from.current = null;
    if (e.type === 'pointerup' && (far > 90 || quick)) { move(window.innerHeight, true); setTimeout(onClose, 160); } else move(0, true);
  };
  return {
    onPointerDown: (e) => { if (!e.isPrimary || e.target.closest('button')) return; from.current = { y: e.clientY, t: e.timeStamp }; e.currentTarget.setPointerCapture?.(e.pointerId); },
    onPointerMove: (e) => { if (from.current) move(Math.max(0, e.clientY - from.current.y)); },
    onPointerUp: end,
    onPointerCancel: end,
  };
}

/** 하단 시트 */
export function Sheet({ title, icon, onClose, children, tall }) {
  const seen = useSeen();
  const box = useRef(null);
  const drag = useDragDown(box, onClose);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  // 화면 맨 바깥에 그려야 아래 메뉴에 가려지지 않는다
  return createPortal(
    <div className="fixed inset-0 z-[2000] bg-deep/50" onClick={onClose}>
      <div className="absolute inset-x-0 flex items-end justify-center" style={seen || { top: 0, height: '100%' }}>
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`only-y sheet-in max-h-[92%] ${tall ? 'h-[92%]' : ''} w-full max-w-lg overflow-y-auto rounded-t-sheet bg-card text-ink px-4 pb-[calc(16px+env(safe-area-inset-bottom))]`}
      >
        <div {...drag} className="sticky top-0 z-20 -mx-4 mb-2 touch-none bg-card px-4 pt-2 pb-1 select-none">
          <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-line" />
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xl leading-7 font-bold">{title}{icon && <img src={icon} alt="" className="h-7 w-auto" />}</h2>
            <IconButton label="닫기" onClick={onClose} className="-mr-2"><X size={22} /></IconButton>
          </div>
        </div>
        {children}
      </div>
      </div>
    </div>,
    document.body,
  );
}

export const isPhoto = (p) => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p || '');

export function Avatar({ member, size = 40 }) {
  const ring = Math.max(2, Math.round(size / 15));
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-full"
      style={{
        width: size, height: size, fontSize: size * 0.56, lineHeight: 1, border: `${ring}px solid ${member.color}`,
        background: `color-mix(in srgb, ${member.color} 22%, #fff)`,
      }}
    >
      {isPhoto(member.photo) ? <img src={member.photo} alt="" className="size-full object-cover" /> : <Emoji e={member.emoji} />}
    </span>
  );
}

/** 스크롤해도 위에 붙어 있는 불투명 헤더. 노치·상태바 자리까지 배경으로 덮는다 */
export function TopBar({ className = '', children }) {
  return (
    <header className="sticky top-0 z-[1040] border-b border-line bg-paper pt-[env(safe-area-inset-top)]">
      <div className={`mx-auto flex min-h-14 max-w-lg items-center gap-2.5 px-4 ${className}`}>{children}</div>
    </header>
  );
}
