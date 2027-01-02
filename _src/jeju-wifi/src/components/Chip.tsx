import type { ReactNode } from 'react'

interface ChipProps {
  selected: boolean
  onClick: () => void
  children: ReactNode
}

export function Chip({ selected, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`h-11 shrink-0 rounded-full border px-4 text-base font-semibold whitespace-nowrap transition-colors ${
        selected ? 'border-basalt bg-basalt text-cream' : 'border-line bg-white text-basalt active:bg-sand'
      }`}
    >
      {children}
    </button>
  )
}
