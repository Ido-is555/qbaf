import { FolderOpen } from 'lucide-react'
import { Card } from '../common/Card'
import { EmptyState } from '../common/EmptyState'
import { SectionHeader } from '../common/SectionHeader'

/** Recent analyses list. There is no analysis history yet, so this always shows the empty state. */
export function RecentAnalyses() {
  return (
    <section aria-labelledby="recent-analyses-title">
      <SectionHeader id="recent-analyses-title" title="ניתוחים אחרונים" />
      <Card>
        <EmptyState
          icon={FolderOpen}
          title="עדיין אין ניתוחים"
          description="ניתוחים שיבוצעו במערכת יופיעו כאן. שמירת היסטוריית ניתוחים תתווסף בהמשך."
        />
      </Card>
    </section>
  )
}
