import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { tabContent } from '@/lib/motion'

export interface TabItem {
  id: string
  label: string
  icon?: ReactNode
  badge?: number
}

export interface TabsProps {
  items: TabItem[]
  value: string
  onValueChange: (v: string) => void
  /** 内容区（key 变化时自动播放淡入+位移动画） */
  children?: ReactNode
  className?: string
  contentClassName?: string
}

/** Tabs：标签切换 + 内容区淡入位移动画（AnimatePresence） */
export function Tabs({
  items,
  value,
  onValueChange,
  children,
  className,
  contentClassName,
}: TabsProps) {
  return (
    <div className={cn('flex flex-col', className)}>
      <div role="tablist" className="flex gap-1 border-b border-line">
        {items.map((item) => {
          const active = item.id === value
          return (
            <button
              key={item.id}
              role="tab"
              aria-selected={active}
              onClick={() => onValueChange(item.id)}
              className={cn(
                'relative flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors outline-none',
                active ? 'text-primary' : 'text-muted hover:text-foreground',
              )}
            >
              {item.icon}
              {item.label}
              {item.badge !== undefined && item.badge > 0 && (
                <span className="rounded-full bg-danger px-1.5 text-[10px] font-bold text-white">
                  {item.badge}
                </span>
              )}
              {active && (
                <motion.span
                  layoutId={`tab-underline-${Math.random()}`}
                  style={{ position: 'absolute', bottom: -1, left: 0, right: 0 }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  className="h-0.5 rounded-full bg-primary"
                />
              )}
            </button>
          )
        })}
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={value}
          variants={tabContent}
          initial="hidden"
          animate="show"
          exit="exit"
          className={cn('flex-1 pt-4', contentClassName)}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
