import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, Hexagon } from 'lucide-react'
import { NavLink, useLocation } from 'react-router'
import { cn } from '@/lib/cn'
import { NAV_ITEMS } from '@/lib/nav'
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'
import { Avatar } from '@/components/ui/avatar'
import { findNavByPath } from '@/lib/nav'

/** 侧边栏：毛玻璃 + 折叠动画（图标旋转 + 文字淡入淡出） + 分层阴影 */
export function Sidebar() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  const mobileOpen = useUiStore((s) => s.mobileNavOpen)
  const setMobileOpen = useUiStore((s) => s.setMobileNavOpen)
  const user = useAuthStore((s) => s.user)
  const location = useLocation()

  return (
    <>
      {/* 移动端遮罩 */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mask"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 76 : 264 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          'glass-strong fixed inset-y-0 left-0 z-40 flex flex-col border-r lg:static lg:z-auto',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          'transition-transform duration-300',
        )}
      >
        {/* Logo */}
        <div
          className={cn(
            'flex h-16 flex-none items-center gap-2.5 border-b border-[var(--border)] px-4',
            collapsed && 'lg:justify-center lg:px-2',
          )}
        >
          <motion.span
            animate={{ rotate: collapsed ? 0 : 8 }}
            whileHover={{ rotate: 90, scale: 1.08 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            className="text-gradient text-3xl"
          >
            <Hexagon size={30} />
          </motion.span>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                key="brand"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col leading-tight"
              >
                <span className="text-base font-bold text-foreground">
                  Aether<span className="text-primary">Deck</span>
                </span>
                <span className="text-[10px] tracking-widest text-faint uppercase">
                  OPS · COMMAND
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 导航 */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4 scrollbar-thin">
          {NAV_ITEMS.map((item) => {
            const active =
              location.pathname.startsWith(item.path) ||
              findNavByPath(location.pathname)?.id === item.id
            const Icon = item.icon
            return (
              <NavLink
                key={item.id}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className="block focus-ring rounded-lg outline-none"
              >
                {({ isActive }) => (
                  <motion.div
                    whileTap={{ scale: 0.97 }}
                    className={cn(
                      'relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      collapsed && 'lg:justify-center lg:px-0',
                      isActive || active
                        ? 'bg-primary-soft text-primary'
                        : 'text-muted hover:bg-surface-2 hover:text-foreground',
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active"
                        className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-primary"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      />
                    )}
                    <motion.span
                      animate={{ rotate: collapsed ? 0 : active ? 6 : 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <Icon size={19} />
                    </motion.span>
                    <AnimatePresence initial={false}>
                      {!collapsed && (
                        <motion.span
                          key="label"
                          initial={{ opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: 'auto' }}
                          exit={{ opacity: 0, width: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden whitespace-nowrap"
                        >
                          {item.label}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}
              </NavLink>
            )
          })}
        </nav>

        {/* 用户 */}
        <div
          className={cn(
            'flex flex-none items-center gap-3 border-t border-[var(--border)] p-4',
            collapsed && 'lg:justify-center lg:px-2',
          )}
        >
          <AnimatePresence initial={false}>
            {user && !collapsed ? (
              <motion.div
                key="user"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex min-w-0 items-center gap-3"
              >
                <Avatar name={user.name} size="sm" />
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
                  <p className="truncate text-xs text-faint">{user.team}</p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="avatar"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {user && <Avatar name={user.name} size="sm" />}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 折叠手柄（桌面端） */}
        <button
          onClick={() => useUiStore.getState().toggleSidebar()}
          className="focus-ring absolute -right-3 top-1/2 z-10 hidden h-7 w-7 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-[var(--shadow-2)] hover:text-primary lg:flex"
          aria-label="折叠侧边栏"
        >
          <motion.span animate={{ rotate: collapsed ? 180 : 0 }} transition={{ duration: 0.3 }}>
            <ChevronLeft size={14} />
          </motion.span>
        </button>
      </motion.aside>
    </>
  )
}
