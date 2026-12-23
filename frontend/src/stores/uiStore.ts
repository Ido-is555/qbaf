import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const NARROW_VIEWPORT_QUERY = '(max-width: 1023px)'

interface UiState {
  sidebarCollapsed: boolean
  toggleSidebar: () => void
}

const prefersCollapsed = () =>
  typeof window !== 'undefined' && window.matchMedia(NARROW_VIEWPORT_QUERY).matches

/** UI preferences only. The sidebar collapse state is persisted between visits. */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: prefersCollapsed(),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
    }),
    {
      name: 'argugraph-ui',
      partialize: (state) => ({ sidebarCollapsed: state.sidebarCollapsed }),
    },
  ),
)
