import type { AnalysisSummary, Leaning } from '../../types/qbaf'
import { cn } from '../../utils/cn'
import { formatStrength } from '../../utils/graphFormat'
import { Card } from '../common/Card'
import { SectionHeader } from '../common/SectionHeader'

const LEANING_LABEL: Record<Leaning, string> = {
  plaintiff: 'נטייה לתובע',
  defendant: 'נטייה לנתבע',
  undecided: 'המאזן אינו מכריע',
}

/** What the graph is made of, and whether the choice of base weights changes the result. */
export function GraphFacts({ summary }: { summary: Readonly<AnalysisSummary> }) {
  const { counts } = summary
  const comparison = summary.weights.comparison
  const facts: [string, number][] = [
    ['טענות התובע', counts.plaintiff],
    ['טענות הנתבע', counts.defendant],
    ['קשרי תמיכה', counts.support],
    ['קשרי התקפה', counts.attack],
  ]
  if (counts.unknown > 0) facts.push(['שיוך לא ידוע', counts.unknown])
  if (counts.court > 0) facts.push(['מיוחסות לבית המשפט', counts.court])

  return (
    <Card as="section" aria-labelledby="facts-title" className="grid gap-x-10 gap-y-6 p-5 @min-[44rem]:grid-cols-2">
      <div>
        <SectionHeader id="facts-title" title="הרכב הגרף" description={`${counts.claims} טענות אושרו בסקירה.`} />
        <dl className="divide-y divide-border text-sm">
          {facts.map(([label, value]) => (
            <div key={label} className="flex justify-between py-1.5">
              <dt className="text-muted">{label}</dt>
              <dd className="font-semibold text-text tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {comparison && (
        <div>
          <SectionHeader title="השוואת משקלים" description="האם המשקל ההתחלתי של הטענות משנה את התוצאה." />
          <table className="w-full text-sm">
            <thead className="text-xs text-muted">
              <tr className="border-b border-border">
                <th scope="col" className="py-1.5 text-start font-medium">משקל</th>
                <th scope="col" className="py-1.5 text-start font-medium">עוצמה</th>
                <th scope="col" className="py-1.5 text-start font-medium">תוצאה</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(['uniform', 'levels'] as const).map((mode) => (
                <tr key={mode} className={cn(summary.weights.mode === mode && 'font-semibold')}>
                  <th scope="row" className="py-1.5 text-start font-[inherit] text-text">
                    {mode === 'uniform' ? 'אחיד' : 'לפי חוזק'}
                    {summary.weights.mode === mode && <span className="ms-1.5 text-xs font-normal text-muted">(מוצג)</span>}
                  </th>
                  <td className="py-1.5 text-text tabular-nums">{formatStrength(comparison[mode].root_strength)}</td>
                  <td className="py-1.5 text-text">{LEANING_LABEL[comparison[mode].leaning]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs leading-5 text-muted">
            {comparison.leaning_changed ? 'התוצאה תלויה בבחירת המשקל, ולכן יש להתייחס אליה בזהירות.' : 'שתי השיטות מגיעות לאותה תוצאה.'} ערכי
            החוזק זמניים.
          </p>
        </div>
      )}
    </Card>
  )
}
