/** 전문가 얼굴과 말풍선. 화면마다 실전 팁 한 줄을 건넨다. */
export default function ExpertTip({ children }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="size-13 shrink-0 rounded-full border border-white/20 bg-[#5f88bd] bg-no-repeat shadow-card"
        style={{ backgroundImage: `url(${import.meta.env.BASE_URL}expert-mascot.png?v=2)`, backgroundSize: '124px auto', backgroundPosition: '-35px -9px' }}
      />
      <p key={children} className="relative animate-pop rounded-2xl bg-white px-3.5 py-2.5 text-[15px] leading-snug font-bold text-slate-900 shadow-card">
        <span className="absolute top-1/2 -left-1 size-3 -translate-y-1/2 rotate-45 rounded-[2px] bg-white" />
        <span className="relative whitespace-pre-line">{children}</span>
      </p>
    </div>
  );
}
