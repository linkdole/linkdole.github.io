import { ArrowUp } from 'lucide-react';
import { useEffect, useState } from 'react';

/** 긴 화면을 내려가면 나타나는 '맨 위로' 단추. box: 스크롤되는 상자의 ref */
export default function ToTop({ box }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = box.current;
    const look = () => setOn(el.scrollTop > 400);
    el.addEventListener('scroll', look, { passive: true });
    return () => el.removeEventListener('scroll', look);
  }, [box]);
  if (!on) return null;
  return (
    <button type="button" onClick={() => box.current.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
      className="absolute right-3 bottom-[calc(128px+env(safe-area-inset-bottom))] z-[1030] flex h-12 items-center gap-1 rounded-full bg-ink pr-4 pl-3 text-sm font-bold text-white shadow-lg shadow-deep/30"><ArrowUp size={20} /> 맨 위로</button>
  );
}
