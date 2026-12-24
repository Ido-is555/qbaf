import { CircleX } from 'lucide-react'

/** The strengths did not settle because of a cycle, so the result cannot be relied on. */
export function ConvergenceAlert() {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm leading-6 text-danger">
      <CircleX className="mt-1 size-4 shrink-0" aria-hidden="true" />
      החישוב לא התייצב בגלל מעגל בגרף. אין להסתמך על התוצאה.
    </p>
  )
}
