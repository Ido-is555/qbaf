import { NAV_SECTIONS } from '../constants/navigation'
import { ROUTES } from '../constants/routes'
import type { NavItem, RouteMeta } from '../types/navigation'

const HOME_ITEM: NavItem | undefined = NAV_SECTIONS.flatMap((s) => s.items).find(
  (item) => item.path === ROUTES.home,
)

const HOME_CRUMBS = HOME_ITEM ? [{ label: HOME_ITEM.label, path: HOME_ITEM.path }] : []

const NOT_FOUND_META: RouteMeta = {
  title: 'הדף לא נמצא',
  breadcrumbs: HOME_CRUMBS,
}

/**
 * Resolves page title, description and breadcrumbs for a pathname from the navigation config.
 * Breadcrumbs list only the ancestors: the current page is already the header title.
 */
export function getRouteMeta(pathname: string): RouteMeta {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname

  for (const section of NAV_SECTIONS) {
    const item = section.items.find((i) => i.path === normalized)
    if (!item) continue

    if (item.path === ROUTES.home) {
      return { title: item.label, description: item.description, breadcrumbs: [] }
    }

    return {
      title: item.label,
      description: item.description,
      breadcrumbs: [...HOME_CRUMBS, { label: section.title }],
      wide: item.wide,
    }
  }

  return NOT_FOUND_META
}
