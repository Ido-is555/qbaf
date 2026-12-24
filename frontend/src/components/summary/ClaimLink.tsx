import { Link } from 'react-router-dom'
import { ROUTES } from '../../constants/routes'
import type { QbafNode } from '../../types/qbaf'

/** A claim's wording, linking to the claim on the map. */
export function ClaimLink({ claim }: { claim: QbafNode }) {
  return (
    <Link
      to={`${ROUTES.graph}?claim=${encodeURIComponent(claim.id)}`}
      className="rounded-sm text-sm leading-6 text-text underline decoration-border underline-offset-4 hover:text-accent hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {claim.claim_he}
    </Link>
  )
}
