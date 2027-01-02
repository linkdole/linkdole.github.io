/** 장실 앱의 마스코트 '똥글이' */
export function Mascot({ className }: { className?: string }) {
  return (
    <svg viewBox="8 6 104 112" className={className} aria-hidden="true">
      <defs>
        {[
          ['mascot-a', '#A86B3C', '#7A4A26'],
          ['mascot-b', '#B97A47', '#8B5630'],
          ['mascot-c', '#C98B55', '#9A6238'],
        ].map(([id, from, to]) => (
          <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
        ))}
      </defs>
      <path d="M14 96c0-14 12-22 24-22h44c12 0 24 8 24 22 0 9-7 14-16 14H30c-9 0-16-5-16-14Z" fill="url(#mascot-a)" />
      <path d="M26 72c0-11 9-18 19-18h30c10 0 19 7 19 18 0 7-5 11-12 11H38c-7 0-12-4-12-11Z" fill="url(#mascot-b)" />
      <path d="M38 52c0-9 7-15 15-15h6c4-1 6-6 4-12 9 2 15 9 15 17 0 7 0 10-1 12-1 5-5 8-10 8H48c-6 0-10-4-10-10Z" fill="url(#mascot-c)" />
      <g fill="none" strokeLinecap="round">
        <path d="M63 25c3-5 2-10-1-14" stroke="#9A6238" strokeWidth="4" />
        <path d="M48 44c3-3 7-4 11-3M36 63c4-3 9-4 14-3M24 87c5-4 12-5 18-4" stroke="#fff" strokeOpacity=".28" strokeWidth="3.5" />
        <path d="M53 97c4 5 10 5 14 0" stroke="#2A1A10" strokeWidth="3.2" />
      </g>
      {[46, 74].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="86" rx="5.2" ry="6.6" fill="#fff" />
          <ellipse cx={x + 1} cy="87.5" rx="3.4" ry="4.4" fill="#2A1A10" />
          <circle cx={x + 2.3} cy="85.6" r="1.3" fill="#fff" />
        </g>
      ))}
      <ellipse cx="35" cy="97" rx="6" ry="3.4" fill="#FF7A7A" opacity=".55" />
      <ellipse cx="85" cy="97" rx="6" ry="3.4" fill="#FF7A7A" opacity=".55" />
    </svg>
  )
}
