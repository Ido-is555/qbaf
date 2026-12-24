import { TrendingDown, TrendingUp } from 'lucide-react'
import type { AnalysisSummary, InfluenceEntry, QbafNode } from '../../types/qbaf'
import { cn } from '../../utils/cn'
import { formatEffect, formatStrength } from '../../utils/graphFormat'
import { Card } from '../common/Card'
import { SectionHeader } from '../common/SectionHeader'
import { SpeakerBadge } from '../graph/SpeakerBadge'
import { ClaimLink } from './ClaimLink'

/** The leading claims. When the third place is tied, every claim that shares it is included. */
function leadingClaims({ top_influential: top, top_is_tied, influence }: Readonly<AnalysisSummary>): InfluenceEntry[] {
  const last = top.at(-1)
  if (!top_is_tied || !last) return top
  return influence.filter((item) => item.effect !== 0 && Math.abs(item.effect) >= Math.abs(last.effect))
}

export function InfluenceList({ summary, claims }: { summary: Readonly<AnalysisSummary>; claims: ReadonlyMap<string, QbafNode> }) {
  const leading = leadingClaims(summary)
  const largest = Math.max(...leading.map((item) => Math.abs(item.effect)), 0)
  const withoutEffect = summary.influence.filter((item) => item.effect === 0).length

  return (
    <Card as="section" aria-labelledby="influence-title" className="p-5">
      <SectionHeader id="influence-title" title="הטענות המשפיעות ביותר" description="כמה משתנה עוצמת הטענה המרכזית כשמסירים כל טענה." />
      {leading.length === 0 && <p className="text-sm text-muted">אין טענות שמשפיעות על הטענה המרכזית.</p>}
      <ol className="divide-y divide-border">
        {leading.map((item) => {
          const claim = claims.get(item.node_id)
          if (!claim) return null
          const strengthens = item.effect > 0
          const Icon = strengthens ? TrendingUp : TrendingDown
          return (
            <li key={item.node_id} className="py-3 first:pt-1 last:pb-1">
              <ClaimLink claim={claim} />
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
                <SpeakerBadge claim={claim} />
                <span className="inline-flex items-center gap-1 font-medium text-text">
                  <Icon className={cn('size-4', strengthens ? 'text-support' : 'text-attack')} aria-hidden="true" />
                  {strengthens ? 'מחזקת' : 'מחלישה'} ב־{formatEffect(item.effect)}
                </span>
                <span className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
                  <span
                    className={cn('block h-full rounded-full', strengthens ? 'bg-support' : 'bg-attack')}
                    style={{ width: `${(Math.abs(item.effect) / largest) * 100}%` }}
                  />
                </span>
                <span>
                  בלעדיה: {formatStrength(item.root_strength_without)}
                  {item.flips_leaning && <span className="font-medium text-text">, והנטייה משתנה</span>}
                </span>
              </div>
            </li>
          )
        })}
      </ol>
      {withoutEffect > 0 && (
        <p className="mt-3 border-t border-border pt-3 text-xs leading-5 text-muted">
          {withoutEffect === 1 ? 'טענה אחת אינה משפיעה' : `${withoutEffect} טענות אינן משפיעות`} על התוצאה.
        </p>
      )}
    </Card>
  )
}
