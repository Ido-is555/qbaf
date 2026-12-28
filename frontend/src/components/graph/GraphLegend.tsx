import { Target } from 'lucide-react'
import { EDGE_DASH, GRAPH_COLORS } from '../../constants/graphConfig'
import { cn } from '../../utils/cn'

const SIDE_ITEMS = [
  { label: 'תובע', swatch: 'border-s-plaintiff' },
  { label: 'נתבע', swatch: 'border-s-defendant' },
  { label: 'בית המשפט', swatch: 'border-s-primary-soft' },
  { label: 'צד לא ידוע', swatch: 'border-dashed border-s-muted/60' },
] as const

const RELATION_ITEMS = [
  { label: 'תמיכה', type: 'support' },
  { label: 'התקפה', type: 'attack' },
] as const

function RelationSwatch({ type }: { type: 'support' | 'attack' }) {
  const color = GRAPH_COLORS[type]
  // Drawn pointing left, the reading direction of the Hebrew label next to it.
  return (
    <svg width="30" height="10" viewBox="0 0 30 10" aria-hidden="true" className="shrink-0">
      <line x1="29" y1="5" x2="7" y2="5" stroke={color} strokeWidth="2" strokeDasharray={EDGE_DASH[type]} />
      <path d="M1 5 L9 1 L9 9 Z" fill={color} />
    </svg>
  )
}

/**
 * What the colors, line styles and arrows on the canvas mean. A strip under the canvas rather than
 * an overlay, so it never hides a claim.
 */
export function GraphLegend() {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-border bg-surface px-3 py-1.5 text-xs text-text">
      <h3 className="font-semibold text-muted @max-[40rem]/graph:sr-only">מקרא</h3>
      <ul className="flex flex-wrap items-center gap-x-3 gap-y-1" aria-label="צבעי הצדדים">
        {SIDE_ITEMS.map((item) => (
          <li key={item.label} className="flex items-center gap-1.5">
            <span className={cn('h-3.5 w-4 rounded-sm border border-s-4 border-border bg-surface', item.swatch)} aria-hidden="true" />
            {item.label}
          </li>
        ))}
      </ul>
      <ul className="flex flex-wrap items-center gap-x-3 gap-y-1" aria-label="סוגי הקשרים">
        {RELATION_ITEMS.map((item) => (
          <li key={item.type} className="flex items-center gap-1.5">
            <RelationSwatch type={item.type} />
            {item.label}
            <span className="sr-only">{item.type === 'attack' ? '(קו מקווקו)' : '(קו רציף)'}</span>
          </li>
        ))}
      </ul>
      <p className="flex items-center gap-1.5">
        <Target className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
        טענה מרכזית
      </p>
      <p className="text-muted @max-[56rem]/graph:sr-only">החץ יוצא מהטענה המשפיעה אל הטענה שהיא תומכת בה או תוקפת אותה.</p>
    </div>
  )
}
