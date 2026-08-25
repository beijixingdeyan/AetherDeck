import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { fadeIn, slideInRight } from '@/lib/motion'

export interface DrawerProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  width?: number
}

/** 右侧抽屉：毛玻璃 + 滑入动画 */
export function Drawer({ open, onClose, title, children, footer, width = 400 }: DrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            variants={fadeIn}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-40 bg-black/35 backdrop-blur-[2px]"
            onClick={onClose}
          />
          <motion.aside
            variants={slideInRight}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0, x: 80, transition: { duration: 0.22 } }}
            className="glass-strong fixed top-0 right-0 bottom-0 z-50 flex flex-col border-l"
            style={{ width, maxWidth: '92vw' }}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h3 className="text-base font-semibold text-foreground">{title}</h3>
              <button
                onClick={onClose}
                className="focus-ring rounded-md p-1.5 text-muted hover:bg-surface-3 hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>
            <div className={cn('flex-1 overflow-y-auto px-5 py-4 scrollbar-thin')}>{children}</div>
            {footer && <div className="border-t border-[var(--border)] px-5 py-3">{footer}</div>}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
