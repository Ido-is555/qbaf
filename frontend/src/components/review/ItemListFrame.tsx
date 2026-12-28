import { SearchX } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '../common/Button'

interface ItemListFrameProps {
  /** Total items of this type, before filtering. */
  total: number
  /** Items left after filtering. */
  shown: number
  /** Editor for a new item, shown above the list. */
  newItemEditor: ReactNode
  emptyMessage: string
  onClearFilters: () => void
  children: ReactNode
}

/** Distinguishes "nothing of this kind" from "nothing matches the filters". */
export function ItemListFrame({ total, shown, newItemEditor, emptyMessage, onClearFilters, children }: ItemListFrameProps) {
  return (
    <div className="space-y-2">
      {newItemEditor}
      {total === 0 ? (
        !newItemEditor && <p className="rounded-lg bg-surface-muted/70 px-3 py-6 text-center text-sm text-muted">{emptyMessage}</p>
      ) : shown === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg bg-surface-muted/70 px-3 py-6 text-center text-sm text-muted">
          <SearchX className="size-5" aria-hidden="true" />
          אין פריטים התואמים לחיפוש ולסינון.
          <Button size="sm" variant="secondary" onClick={onClearFilters}>
            ניקוי החיפוש והסינון
          </Button>
        </div>
      ) : (
        <ul className="space-y-2">{children}</ul>
      )}
    </div>
  )
}
