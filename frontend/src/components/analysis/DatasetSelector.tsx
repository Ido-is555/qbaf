import { CloudUpload, Database } from 'lucide-react'
import { Button } from '../common/Button'
import { EmptyState } from '../common/EmptyState'

interface DatasetSelectorProps {
  onSwitchToUpload: () => void
}

/**
 * Selecting a judgment from the case dataset. Shows an unavailable state until the dataset API
 * exists; no records are listed before then.
 */
export function DatasetSelector({ onSwitchToUpload }: DatasetSelectorProps) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-background">
      <EmptyState
        icon={Database}
        title="המאגר אינו זמין עדיין"
        description="בחירת פסק דין ממאגר תתאפשר לאחר חיבור ממשק המאגר. בינתיים ניתן להעלות קובץ."
        action={
          <Button size="sm" variant="secondary" icon={CloudUpload} onClick={onSwitchToUpload}>
            מעבר להעלאת קובץ
          </Button>
        }
      />
    </div>
  )
}
