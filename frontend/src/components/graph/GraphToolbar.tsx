import { useReactFlow } from '@xyflow/react'
import { LayoutGrid, Maximize2, Minimize2, Scan, X, ZoomIn, ZoomOut, type LucideIcon } from 'lucide-react'
import { cn } from '../../utils/cn'

interface ToolButtonProps {
  label: string
  icon: LucideIcon
  onClick: () => void
  pressed?: boolean
  showLabel?: boolean
}

function ToolButton({ label, icon: Icon, onClick, pressed, showLabel = false }: ToolButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={showLabel ? undefined : label}
      aria-pressed={pressed}
      title={label}
      className={cn(
        'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold text-muted transition-colors hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
        showLabel ? 'px-2.5' : 'w-8',
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      {showLabel && label}
    </button>
  )
}

interface GraphToolbarProps {
  isFullscreen: boolean
  fullscreenSupported: boolean
  onToggleFullscreen: () => void
  onResetLayout: () => void
  hasSelection: boolean
  onClearSelection: () => void
  /** Fits the whole graph into view (and resumes automatic fitting). */
  onFit: () => void
  /** Called when the user changes the zoom here, so automatic fitting stops. */
  onViewChosen: () => void
}

const ZOOM = { duration: 200 } as const

/** Zoom, fit, layout reset, fullscreen and clearing the selection. Panning is by dragging the canvas. */
export function GraphToolbar({ isFullscreen, fullscreenSupported, onToggleFullscreen, onResetLayout, hasSelection, onClearSelection, onFit, onViewChosen }: GraphToolbarProps) {
  const { zoomIn, zoomOut } = useReactFlow()
  const zoom = (change: typeof zoomIn) => {
    onViewChosen()
    void change(ZOOM)
  }

  return (
    <div role="toolbar" aria-label="פקדי הגרף" className="flex shrink-0 items-center gap-0.5">
      {hasSelection && <ToolButton label="ניקוי הבחירה" icon={X} onClick={onClearSelection} showLabel />}
      <ToolButton label="הגדלה" icon={ZoomIn} onClick={() => zoom(zoomIn)} />
      <ToolButton label="הקטנה" icon={ZoomOut} onClick={() => zoom(zoomOut)} />
      <ToolButton label="התאמה לתצוגה" icon={Scan} onClick={onFit} />
      <ToolButton label="סידור אוטומטי מחדש" icon={LayoutGrid} onClick={onResetLayout} />
      {fullscreenSupported && (
        <ToolButton
          label={isFullscreen ? 'יציאה ממסך מלא' : 'מסך מלא'}
          icon={isFullscreen ? Minimize2 : Maximize2}
          onClick={onToggleFullscreen}
          pressed={isFullscreen}
        />
      )}
    </div>
  )
}
