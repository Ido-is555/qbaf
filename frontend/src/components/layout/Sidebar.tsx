import { PanelRightClose, PanelRightOpen } from 'lucide-react'
import type { NavSection } from '../../types/navigation'
import { cn } from '../../utils/cn'
import { BrandLogo } from './BrandLogo'
import { SidebarSection } from './SidebarSection'

interface SidebarProps {
  sections: NavSection[]
  collapsed: boolean
  onToggle: () => void
}

const NAV_ID = 'sidebar-navigation'

export function Sidebar({ sections, collapsed, onToggle }: SidebarProps) {
  const ToggleIcon = collapsed ? PanelRightOpen : PanelRightClose
  const toggleLabel = collapsed ? 'הרחבת התפריט' : 'כיווץ התפריט'

  return (
    <aside
      className={cn(
        'sticky top-0 flex h-dvh shrink-0 flex-col border-e border-border bg-surface',
        'transition-[width] duration-200 motion-reduce:transition-none',
        collapsed ? 'w-sidebar-collapsed' : 'w-sidebar',
      )}
    >
      <div className={cn('flex h-14 shrink-0 items-center px-4', collapsed && 'justify-center px-0')}>
        <BrandLogo compact={collapsed} />
      </div>

      <nav
        id={NAV_ID}
        aria-label="ניווט ראשי"
        // Tooltips of the collapsed state extend beyond the sidebar, so no scroll clipping there.
        className={cn(
          'flex-1 space-y-4 px-2.5 py-3',
          collapsed ? 'overflow-visible' : 'overflow-y-auto',
        )}
      >
        {sections.map((section) => (
          <SidebarSection key={section.id} section={section} collapsed={collapsed} />
        ))}
      </nav>

      <div className="shrink-0 border-t border-border p-2.5">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-controls={NAV_ID}
          aria-label={collapsed ? toggleLabel : undefined}
          title={collapsed ? toggleLabel : undefined}
          className={cn(
            'flex h-control w-full items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-muted transition-colors',
            'hover:bg-surface-muted hover:text-text',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
            collapsed && 'justify-center',
          )}
        >
          <ToggleIcon className="size-4.5 shrink-0" aria-hidden="true" />
          {!collapsed && <span>{toggleLabel}</span>}
        </button>
      </div>
    </aside>
  )
}
