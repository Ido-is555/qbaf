import { useEffect, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { APP_NAME } from '../constants/navigation'
import type { RouteMeta } from '../types/navigation'
import { getRouteMeta } from '../utils/routeMeta'

/** Returns metadata for the current route and keeps the document title in sync. */
export function useRouteMeta(): RouteMeta {
  const { pathname } = useLocation()
  const meta = useMemo(() => getRouteMeta(pathname), [pathname])

  useEffect(() => {
    document.title = `${meta.title} | ${APP_NAME}`
  }, [meta.title])

  return meta
}
