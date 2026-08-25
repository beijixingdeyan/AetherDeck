import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router'

// 样式必须最先引入（Tailwind v4 CSS-first 配置）
import '@/styles/index.css'

import { router } from '@/router'
import { applyTheme, watchSystemTheme } from '@/lib/theme'
import { useThemeStore } from '@/stores/theme'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 15_000 },
  },
})

// 主题启动引导：应用持久化偏好，并跟随系统深色模式
const bootPref = useThemeStore.getState().pref
applyTheme(bootPref)
watchSystemTheme(() => {
  const pref = useThemeStore.getState().pref
  if (pref.mode === 'system') applyTheme(pref)
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
