import { TriangleAlert } from 'lucide-react'
import { NON_CONVERGED } from '../../constants/graphConfig'

/** The details panel's version of the summary bar's warning: the scores below are not reliable. */
export function NonConvergedNotice() {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs leading-5" data-non-converged>
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
      <p className="text-text">
        <span className="block font-semibold text-danger">{NON_CONVERGED.title}</span>
        {NON_CONVERGED.text}
      </p>
    </div>
  )
}
