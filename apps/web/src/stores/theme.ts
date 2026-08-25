import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { ThemePreference } from '@aether/shared'
import { DEFAULT_PREFERENCE } from '@/lib/theme'

interface ThemeState {
  pref: ThemePreference
  setPref: (p: Partial<ThemePreference>) => void
  reset: () => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      pref: DEFAULT_PREFERENCE,
      setPref: (p) => set((s) => ({ pref: { ...s.pref, ...p } })),
      reset: () => set({ pref: DEFAULT_PREFERENCE }),
    }),
    { name: 'aether.theme.v1' },
  ),
)
