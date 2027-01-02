import { ChevronDown } from 'lucide-react'

interface AccordionItem {
  q: string
  a: string[]
}

export function Accordion({ items }: { items: AccordionItem[] }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-white">
      {items.map(({ q, a }) => (
        <details key={q} className="group">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-lg leading-snug font-bold [&::-webkit-details-marker]:hidden">
            {q}
            <ChevronDown className="size-6 shrink-0 text-tang-deep transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          {a.length > 1 ? (
            <ol className="list-decimal space-y-2 pr-5 pb-5 pl-10 marker:font-bold marker:text-tang-deep">
              {a.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
          ) : (
            <p className="px-5 pb-5">{a[0]}</p>
          )}
        </details>
      ))}
    </div>
  )
}
