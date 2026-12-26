import { useEffect, useRef } from 'react';
import { onBack } from '../platform/back.js';

/** 아래에서 올라오는 안내창. 바깥을 누르거나 Esc로 닫는다. */
export default function Sheet({ label, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    const offBack = onBack(() => {
      onClose();
      return true;
    });
    return () => {
      removeEventListener('keydown', onKey);
      offBack();
    };
  }, [onClose]);

  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end bg-black/60" onClick={onClose}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        className="no-bar max-h-[90%] animate-sheet overflow-y-auto rounded-t-3xl border-t border-white/12 bg-[#121b31] px-5 pt-6 pb-[max(var(--sab),20px)] outline-none"
      >
        {children}
      </div>
    </div>
  );
}
