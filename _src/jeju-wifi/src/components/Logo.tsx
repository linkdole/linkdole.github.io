/** 제주 오름 능선을 와이파이 신호처럼 겹친 앱 표시 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="13" fill="#F97316" />
      <g fill="none" stroke="#2B2420" strokeWidth="4.2" strokeLinecap="round">
        <path d="M8 24.5C14 14.5 18.5 11 24 11s10 3.500 16 13.500" />
        <path d="M14.500 29.500C18 23.500 20.700 21.200 24 21.200s6 2.300 9.500 8.300" />
      </g>
      <path d="M17.500 38c2-4.800 4-7 6.500-7s4.500 2.200 6.500 7z" fill="#2B2420" />
    </svg>
  )
}
