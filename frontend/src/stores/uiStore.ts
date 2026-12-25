import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const NARROW_VIEWPORT_QUERY = '(max-width: 1023px)'

interface UiState {
  sidebarCollapsed: boolean
  /**
   * True once the user has opened or closed the sidebar themselves. Until then, wide workspaces
   * (the graph) may compact it on narrower screens; afterwards the user's choice always applies.
   */
  sidebarChosen: boolean
  setSidebarCollapsed: (collapsed: boolean) => void
}

const prefersCollapsed = () =>
  typeof window !== 'undefined' && window.matchMedia(NARROW_VIEWPORT_QUERY).matches

/** UI preferences only. The sidebar state is persisted between visits. */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: prefersCollapsed(),
      sidebarChosen: false,
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed, sidebarChosen: true }),
    }),
    {
      name: 'argugraph-ui',
      partialize: (state) => ({ sidebarCollapsed: state.sidebarCollapsed, sidebarChosen: state.sidebarChosen }),
    },
  ),
)
