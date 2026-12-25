import type { NavSection } from '../../types/navigation'
import { SidebarNavItem } from './SidebarNavItem'

interface SidebarSectionProps {
  section: NavSection
  collapsed: boolean
}

export function SidebarSection({ section, collapsed }: SidebarSectionProps) {
  const headingId = `sidebar-section-${section.id}`

  return (
    <div role="group" aria-labelledby={headingId}>
      <p
        id={headingId}
        className={collapsed ? 'sr-only' : 'mb-1 px-2.5 text-xs font-semibold text-muted'}
      >
        {section.title}
      </p>
      {collapsed && <div className="mx-2.5 mb-2 border-t border-border" aria-hidden="true" />}
      <ul className="space-y-0.5">
        {section.items.map((item) => (
          <SidebarNavItem key={item.id} item={item} collapsed={collapsed} />
        ))}
      </ul>
    </div>
  )
}
