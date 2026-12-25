import { NavLink } from 'react-router-dom'
import { ROUTES } from '../../constants/routes'
import type { NavItem } from '../../types/navigation'
import { cn } from '../../utils/cn'

interface SidebarNavItemProps {
  item: NavItem
  collapsed: boolean
}

export function SidebarNavItem({ item, collapsed }: SidebarNavItemProps) {
  const { icon: Icon, label, path } = item

  return (
    <li>
      <NavLink
        to={path}
        end={path === ROUTES.home}
        className={({ isActive }) =>
          cn(
            'group relative flex h-control items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
            collapsed && 'justify-center',
            isActive
              ? 'bg-accent/10 font-semibold text-accent'
              : 'font-medium text-muted hover:bg-surface-muted hover:text-text',
          )
        }
      >
        <Icon className="size-4.5 shrink-0" aria-hidden="true" />
        {/* Label stays in the accessibility tree when collapsed; only its visual is hidden. */}
        <span className={collapsed ? 'sr-only' : 'truncate'}>{label}</span>
        {collapsed && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute start-full top-1/2 z-50 ms-3 -translate-y-1/2 whitespace-nowrap rounded-md bg-primary px-2 py-1 text-xs font-medium text-white opacity-0 shadow-card transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            {label}
          </span>
        )}
      </NavLink>
    </li>
  )
}
