import { Outlet } from 'react-router-dom'
import { Header } from '../components/layout/Header'
import { PageContainer } from '../components/layout/PageContainer'
import { Sidebar } from '../components/layout/Sidebar'
import { NAV_SECTIONS } from '../constants/navigation'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useRouteMeta } from '../hooks/useRouteMeta'
import { useUiStore } from '../stores/uiStore'
import { cn } from '../utils/cn'

const MAIN_CONTENT_ID = 'main-content'

/** Below this width, wide workspaces compact the sidebar unless the user has chosen otherwise. */
const COMPACT_SIDEBAR_QUERY = '(max-width: 1439px)'

/** App shell: sidebar on the inline start (right in RTL), header above the routed page. */
export function MainLayout() {
  const storedCollapsed = useUiStore((state) => state.sidebarCollapsed)
  const sidebarChosen = useUiStore((state) => state.sidebarChosen)
  const setSidebarCollapsed = useUiStore((state) => state.setSidebarCollapsed)
  const meta = useRouteMeta()
  const narrowDesktop = useMediaQuery(COMPACT_SIDEBAR_QUERY)
  // Wide workspaces (the graph) start with a compact sidebar on narrower screens; other routes and
  // any explicit choice of the user are unaffected.
  const sidebarCollapsed = meta.wide && narrowDesktop && !sidebarChosen ? true : storedCollapsed

  return (
    // Wide workspaces fill the viewport from lg: the page scrolls inside <main>, so the workspace can
    // size itself to the height that is left below the header.
    <div className={cn('flex min-h-dvh bg-background', meta.wide && 'lg:h-dvh')}>
      <a
        href={`#${MAIN_CONTENT_ID}`}
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-accent focus:shadow-card"
      >
        דילוג לתוכן הראשי
      </a>

      <Sidebar sections={NAV_SECTIONS} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      <div className={cn('flex min-w-0 flex-1 flex-col', meta.wide && 'lg:min-h-0')}>
        <Header meta={meta} />
        <main id={MAIN_CONTENT_ID} tabIndex={-1} className={cn('flex-1 focus:outline-none', meta.wide && 'lg:flex lg:min-h-0 lg:flex-col lg:overflow-y-auto')}>
          <PageContainer wide={meta.wide} className={meta.wide ? 'py-3 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col' : 'py-6'}>
            <Outlet />
          </PageContainer>
        </main>
      </div>
    </div>
  )
}
