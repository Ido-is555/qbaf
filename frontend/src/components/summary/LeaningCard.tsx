import { LEANING_THRESHOLDS } from '../../constants/graphConfig'
import { ROOT_STRENGTH_NOTE } from '../../constants/reviewConfig'
import type { AnalysisSummary, QbafNode } from '../../types/qbaf'
import { formatStrength } from '../../utils/graphFormat'
import { Card } from '../common/Card'

/** The result: which side the model leans to, and where the central claim falls on the scale. */
export function LeaningCard({ summary, root }: { summary: Readonly<AnalysisSummary>; root: QbafNode }) {
  // The scale runs from the defendant to the plaintiff, whichever side raised the central claim.
  const towardsPlaintiff = root.side === 'defendant' ? 1 - summary.root_strength : summary.root_strength
  const fromStart = (value: number) => `${(1 - value) * 100}%`

  return (
    <Card as="section" aria-labelledby="leaning-title" className="p-6">
      <h2 id="leaning-title" className="text-hero-title font-semibold text-text">
        {summary.leaning_he}
      </h2>
      <p className="mt-1 max-w-[70ch] text-sm leading-6 text-muted">{ROOT_STRENGTH_NOTE}</p>

      <div className="mt-6" role="img" aria-label={`עוצמת הטענה המרכזית ${formatStrength(summary.root_strength)}. ${summary.leaning_he}.`}>
        {/* Right to left: plaintiff at the start, defendant at the end. */}
        <div className="relative h-3">
          <div className="absolute inset-0 flex gap-0.5">
            <span className="rounded-s-full bg-plaintiff/30" style={{ width: fromStart(LEANING_THRESHOLDS.plaintiff) }} />
            <span className="flex-1 bg-border" />
            <span className="rounded-e-full bg-defendant/35" style={{ width: `${LEANING_THRESHOLDS.defendant * 100}%` }} />
          </div>
          <span
            className="absolute -top-1.5 h-6 w-1.5 rounded-full bg-primary ring-2 ring-surface"
            style={{ insetInlineStart: `calc(${fromStart(towardsPlaintiff)} - 3px)` }}
          />
        </div>
        <div className="mt-2.5 flex justify-between text-xs font-medium text-muted">
          <span>נטייה לתובע</span>
          <span>לא מכריע</span>
          <span>נטייה לנתבע</span>
        </div>
      </div>

      <div className="mt-5 border-t border-border pt-4">
        <p className="text-sm text-muted">
          הטענה המרכזית, בעוצמה <span className="font-semibold text-text tabular-nums">{formatStrength(summary.root_strength)}</span>
        </p>
        <p className="mt-1 max-w-[75ch] text-base leading-7 text-text">{root.claim_he}</p>
      </div>
    </Card>
  )
}
