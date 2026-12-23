import { Outlet } from 'react-router-dom'
import { Header } from '../components/layout/Header'
import { PageContainer } from '../components/layout/PageContainer'
import { Sidebar } from '../components/layout/Sidebar'
import { NAV_SECTIONS } from '../constants/navigation'
import { useRouteMeta } from '../hooks/useRouteMeta'
import { useUiStore } from '../stores/uiStore'

const MAIN_CONTENT_ID = 'main-content'

/** App shell: sidebar on the inline start (right in RTL), header above the routed page. */
export function MainLayout() {
  const sidebarCollapsed = useUiStore((state) => state.sidebarCollapsed)
  const toggleSidebar = useUiStore((state) => state.toggleSidebar)
  const meta = useRouteMeta()

  return (
    <div className="flex min-h-dvh bg-background">
      <a
        href={`#${MAIN_CONTENT_ID}`}
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-accent focus:shadow-card"
      >
        דילוג לתוכן הראשי
      </a>

      <Sidebar sections={NAV_SECTIONS} collapsed={sidebarCollapsed} onToggle={toggleSidebar} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header meta={meta} />
        <main id={MAIN_CONTENT_ID} tabIndex={-1} className="flex-1 focus:outline-none">
          <PageContainer className="py-6">
            <Outlet />
          </PageContainer>
        </main>
      </div>
    </div>
  )
}
