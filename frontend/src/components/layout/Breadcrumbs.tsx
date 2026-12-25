import { ChevronLeft } from 'lucide-react'
import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import type { Breadcrumb } from '../../types/navigation'

interface BreadcrumbsProps {
  /** Ancestors of the current page; the page itself is shown by the header title. */
  items: Breadcrumb[]
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav aria-label="נתיב ניווט" className="mb-1">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-muted">
        {items.map((crumb, index) => (
          <Fragment key={`${crumb.label}-${index}`}>
            {index > 0 && (
              <li aria-hidden="true">
                <ChevronLeft className="size-3.5" />
              </li>
            )}
            <li>
              {crumb.path ? (
                <Link
                  to={crumb.path}
                  className="rounded transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span>{crumb.label}</span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  )
}
