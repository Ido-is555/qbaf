import { MousePointerClick, Quote } from 'lucide-react'
import { describeReasons } from '../../constants/graphConfig'
import { QUOTE_DISCLAIMER, RELATION_TYPE_DISPLAY } from '../../constants/reviewConfig'
import type { AnalysisSummary, EdgeType, InfluenceEntry, Qbaf, QbafNode } from '../../types/qbaf'
import { cn } from '../../utils/cn'
import { formatEffect, formatStrength } from '../../utils/graphFormat'
import { QuoteStatusBadge } from '../review/ReviewBadges'
import { SpeakerBadge } from './SpeakerBadge'

interface ClaimDetailsProps {
  qbaf: Readonly<Qbaf>
  summary: Readonly<AnalysisSummary>
  selectedId: string | null
  onSelect: (id: string) => void
}

/** Everything known about the selected claim: strength, influence, quote and its relations. */
export function ClaimDetails({ qbaf, summary, selectedId, onSelect }: ClaimDetailsProps) {
  const claim = qbaf.nodes.find((node) => node.id === selectedId)
  if (!claim) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 py-8 text-center text-sm leading-6 text-muted">
        <MousePointerClick className="mb-2 size-5" aria-hidden="true" />
        בחירת טענה במפה תציג כאן את הציטוט, העוצמה וההשפעה שלה.
      </div>
    )
  }

  const byId = new Map(qbaf.nodes.map((node) => [node.id, node]))
  const incoming = qbaf.edges.filter((edge) => edge.target === claim.id)
  const outgoing = qbaf.edges.filter((edge) => edge.source === claim.id)
  const influence = summary.influence.find((item) => item.node_id === claim.id)
  const quote = claim.evidence.quote_he

  return (
    <div className="space-y-4 p-4" aria-live="polite">
      <div>
        <SpeakerBadge claim={claim} />
        <p className="mt-2 text-sm leading-6 font-medium break-words text-text">{claim.claim_he}</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-muted">משקל התחלתי</dt>
          <dd className="font-semibold text-text tabular-nums">{formatStrength(claim.base_score)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">עוצמה מחושבת</dt>
          <dd className="font-semibold text-text tabular-nums">{formatStrength(claim.final_score)}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs text-muted">השפעה על הטענה המרכזית</dt>
          <dd className="leading-6 text-text">{claim.is_root ? 'זו הטענה המרכזית.' : describeInfluence(influence)}</dd>
        </div>
      </dl>

      {claim.unclear_reasons.length > 0 && (
        <p className="rounded-lg bg-uncertain/10 px-3 py-2 text-sm leading-6 text-text">
          <span className="font-semibold text-uncertain">לא חד־משמעית: </span>
          {describeReasons(claim.unclear_reasons)}
        </p>
      )}

      <section>
        <h3 className="text-xs font-semibold text-muted">ציטוט מהמסמך</h3>
        {quote && (
          <blockquote className="mt-1 flex gap-2 rounded-lg bg-surface-muted/70 px-3 py-2 text-sm leading-6 text-text">
            <Quote className="mt-1 size-3.5 shrink-0 text-muted" aria-hidden="true" />
            <span dir="rtl" className="min-w-0 break-words">{quote}</span>
          </blockquote>
        )}
        <div className="mt-1.5">
          <QuoteStatusBadge status={claim.evidence.quote_status} />
        </div>
        {quote && <p className="mt-1 text-xs leading-5 text-muted">{QUOTE_DISCLAIMER}</p>}
      </section>

      <RelatedClaims
        title="משפיעות עליה"
        empty="אין טענות שתומכות בה או תוקפות אותה."
        items={incoming.map((edge) => ({ key: edge.id, type: edge.type, claim: byId.get(edge.source) }))}
        onSelect={onSelect}
      />
      <RelatedClaims
        title="היא משפיעה על"
        empty={claim.is_root ? null : 'אינה קשורה לאף טענה אחרת.'}
        items={outgoing.map((edge) => ({ key: edge.id, type: edge.type, claim: byId.get(edge.target) }))}
        onSelect={onSelect}
      />
    </div>
  )
}

function describeInfluence(influence: InfluenceEntry | undefined): string {
  if (!influence || influence.direction === 'none') return 'אין השפעה על התוצאה.'
  const verb = influence.direction === 'strengthens' ? 'מחזקת' : 'מחלישה'
  const flip = influence.flips_leaning ? ' בלעדיה הנטייה משתנה.' : ''
  return `${verb} אותה ב־${formatEffect(influence.effect)}.${flip}`
}

interface RelatedItem {
  key: string
  type: EdgeType
  claim: QbafNode | undefined
}

function RelatedClaims({ title, empty, items, onSelect }: { title: string; empty: string | null; items: RelatedItem[]; onSelect: (id: string) => void }) {
  if (items.length === 0 && empty === null) return null
  return (
    <section>
      <h3 className="text-xs font-semibold text-muted">{title}</h3>
      {items.length === 0 && <p className="mt-1 text-sm text-muted">{empty}</p>}
      <ul className="mt-1 space-y-1">
        {items.map(({ key, type, claim }) => {
          if (!claim) return null
          const { icon: Icon, label, text } = RELATION_TYPE_DISPLAY[type]
          return (
            <li key={key}>
              <button
                type="button"
                onClick={() => onSelect(claim.id)}
                className="flex w-full items-start gap-2 rounded-md px-1.5 py-1 text-start text-sm leading-6 text-text hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Icon className={cn('mt-1 size-4 shrink-0', text)} aria-hidden="true" />
                <span className="line-clamp-2 min-w-0">
                  <span className={cn('font-medium', text)}>{label}: </span>
                  {claim.claim_he}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
