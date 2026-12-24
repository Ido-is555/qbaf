import type { QbafNode } from '../../types/qbaf'
import { cn } from '../../utils/cn'
import { Card } from '../common/Card'
import { SpeakerBadge } from './SpeakerBadge'

/** Approved claims without any relation: shown, never hidden, but outside the map. */
export function IsolatedClaims({ claims, selectedId, onSelect }: { claims: QbafNode[]; selectedId: string | null; onSelect: (id: string) => void }) {
  if (claims.length === 0) return null
  return (
    <Card as="section" aria-labelledby="isolated-claims-title" className="p-4">
      <h2 id="isolated-claims-title" className="text-base font-semibold text-text">
        טענות ללא קשרים ({claims.length})
      </h2>
      <p className="mt-0.5 text-sm text-muted">אושרו בסקירה, אך אינן קשורות לטענות אחרות ולכן אינן משפיעות על התוצאה.</p>
      <ul className="mt-3 grid gap-2 @min-[44rem]:grid-cols-2">
        {claims.map((claim) => (
          <li key={claim.id}>
            <button
              type="button"
              aria-pressed={claim.id === selectedId}
              onClick={() => onSelect(claim.id)}
              className={cn(
                'flex h-full w-full flex-col items-start gap-1.5 rounded-lg border px-3 py-2 text-start hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-accent',
                claim.id === selectedId ? 'border-accent' : 'border-border',
              )}
            >
              <SpeakerBadge claim={claim} />
              <span className="line-clamp-2 text-sm leading-6 text-text">{claim.claim_he}</span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  )
}
