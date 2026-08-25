import { create } from 'zustand'

interface UiState {
  sidebarCollapsed: boolean
  mobileNavOpen: boolean
  /** SSE presence 中显示的在线同事 */
  presenceUsers: string[]
  toggleSidebar: () => void
  setMobileNavOpen: (v: boolean) => void
  setPresenceUsers: (users: string[]) => void
}

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: false,
  mobileNavOpen: false,
  presenceUsers: [],
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileNavOpen: (v) => set({ mobileNavOpen: v }),
  setPresenceUsers: (users) => set({ presenceUsers: users }),
}))
