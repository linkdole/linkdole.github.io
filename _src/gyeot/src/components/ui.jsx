import { X } from 'lucide-react';
import { useEffect } from 'react';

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

/** 하단 시트 */
export function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-deep/50" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-sheet bg-card text-ink px-4 pt-4 pb-[calc(16px+env(safe-area-inset-bottom))]"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl leading-7 font-bold">{title}</h2>
          <IconButton label="닫기" onClick={onClose} className="-mr-2"><X size={22} /></IconButton>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Avatar({ member, size = 40 }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-white"
      style={{ width: size, height: size, border: `3px solid ${member.color}`, fontSize: size * 0.52, lineHeight: 1 }}
    >
      {member.emoji}
    </span>
  );
}
