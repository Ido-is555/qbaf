import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  id: string
  label: string
  path: string
  icon: LucideIcon
  /** One-line description shown under the page title in the header. */
  description: string
  /** Uses the full width of the content area instead of the standard reading width (e.g. the graph). */
  wide?: boolean
}

export interface NavSection {
  id: string
  title: string
  items: NavItem[]
}

export interface Breadcrumb {
  label: string
  /** Omitted for non-navigable crumbs, such as section titles. */
  path?: string
}

export interface RouteMeta {
  title: string
  description?: string
  breadcrumbs: Breadcrumb[]
  /** See NavItem.wide. */
  wide?: boolean
}
