import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Outlet } from 'react-router'
import { Sidebar } from './sidebar'
import { Topbar } from './topbar'
import { ToastViewport } from '@/components/ui/toast-viewport'
import { useSse } from '@/lib/useSse'
import { useThemeStore } from '@/stores/theme'
import { applyTheme } from '@/lib/theme'

/** 应用外壳：侧边栏（毛玻璃折叠）+ 顶栏 + 内容区 + Toast */
export function AppShell() {
  const { connected } = useSse()
  const pref = useThemeStore((s) => s.pref)

  // 每次偏好变化同步到 document（主题切换平滑过渡）
  applyTheme(pref)

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar connected={connected} />
        <main className="relative flex-1 overflow-y-auto scrollbar-thin">
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <AppBackdrop />
          </div>
          <div className="relative mx-auto max-w-[1480px] p-4 lg:p-6">
            <Outlet />
          </div>
        </main>
      </div>
      <ToastViewport />
    </div>
  )
}

/** 背景光斑（悬浮动画） */
function AppBackdrop() {
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.5 }}
        transition={{ duration: 2 }}
        className="absolute -top-40 left-[8%] h-[420px] w-[420px] rounded-full blur-[110px]"
        style={{ background: 'var(--primary-glass)' }}
      />
      <motion.div
        className="absolute -bottom-32 right-[4%] h-[360px] w-[360px] rounded-full blur-[100px]"
        style={{ background: 'color-mix(in oklch, var(--accent) 9%, transparent)' }}
        animate={{
          opacity: [0.3, 0.55, 0.3],
          scale: [1, 1.2, 1],
          transition: { duration: 18, repeat: Infinity, ease: 'easeInOut' },
        }}
      />
    </>
  )
}

/** 页面统一入场/退场包装 */
export function PageMotion({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}
