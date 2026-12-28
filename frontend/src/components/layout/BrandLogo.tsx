import { Scale } from 'lucide-react'
import { Link } from 'react-router-dom'
import { APP_NAME } from '../../constants/navigation'
import { ROUTES } from '../../constants/routes'

interface BrandLogoProps {
  /** Show only the mark, for the collapsed sidebar. */
  compact?: boolean
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <Link
      to={ROUTES.home}
      aria-label={`${APP_NAME} – מעבר לסקירה הכללית`}
      className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
        <Scale className="size-4.5" aria-hidden="true" />
      </span>
      {!compact && (
        <span className="flex min-w-0 flex-col">
          <span dir="ltr" className="text-start text-base font-bold leading-5 text-primary">
            {APP_NAME}
          </span>
          <span className="truncate text-xs text-muted">ניתוח טיעונים משפטיים</span>
        </span>
      )}
    </Link>
  )
}
