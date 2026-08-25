import { motion } from 'framer-motion'
import { LogOut, Menu, Moon, Sun, Wifi, WifiOff } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Breadcrumb } from './breadcrumb'
import { Avatar } from '@/components/ui/avatar'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'
import { useUiStore } from '@/stores/ui'
import { applyTheme, resolveMode } from '@/lib/theme'
import { cn } from '@/lib/cn'

/** 顶栏：折叠/移动端按钮、面包屑、连接状态、主题切换、用户菜单 */
export function Topbar({ connected }: { connected: boolean }) {
  const user = useAuthStore((s) => s.user)
  const signOut = useAuthStore((s) => s.signOut)
  const setMobileOpen = useUiStore((s) => s.setMobileNavOpen)
  const toggleSidebar = useUiStore((s) => s.toggleSidebar)
  const pref = useThemeStore((s) => s.pref)
  const setPref = useThemeStore((s) => s.setPref)
  const navigate = useNavigate()

  const dark = resolveMode(pref.mode) === 'dark'

  const handleToggleTheme = () => {
    setPref({ mode: dark ? 'light' : 'dark' })
    applyTheme({ ...pref, mode: dark ? 'light' : 'dark' })
  }

  return (
    <header className="glass-strong sticky top-0 z-20 flex h-16 flex-none items-center justify-between gap-3 border-b px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={() => setMobileOpen(true)}
          className="focus-ring rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-foreground lg:hidden"
          aria-label="打开菜单"
        >
          <Menu size={18} />
        </button>
        <button
          onClick={toggleSidebar}
          className="focus-ring hidden rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-foreground lg:block"
          aria-label="折叠侧边栏"
        >
          <Menu size={18} />
        </button>
        <Breadcrumb />
      </div>

      <div className="flex items-center gap-2">
        {/* 实时连接状态 */}
        <span
          className={cn(
            'hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium sm:flex',
            connected ? 'text-success bg-success-soft' : 'text-muted bg-surface-3',
          )}
        >
          {connected ? <Wifi size={13} /> : <WifiOff size={13} />}
          {connected ? '实时连接' : '连接中…'}
        </span>

        {/* 主题切换（旋转动画） */}
        <motion.button
          data-testid="theme-toggle"
          onClick={handleToggleTheme}
          whileTap={{ scale: 0.9 }}
          className="focus-ring rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-foreground"
          aria-label="切换明暗主题"
        >
          <motion.span
            key={dark ? 'moon' : 'sun'}
            initial={{ rotate: -120, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="block"
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </motion.span>
        </motion.button>

        {/* 用户菜单 */}
        {user && (
          <div className="flex items-center gap-2 pl-1">
            <Avatar name={user.name} size="sm" />
            <button
              onClick={() => {
                signOut()
                navigate('/login')
              }}
              className="focus-ring hidden items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-muted transition-colors hover:bg-surface-2 hover:text-danger sm:flex"
              aria-label="退出登录"
            >
              <LogOut size={14} />
              退出
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
