import { motion } from 'framer-motion'
import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
  /** 毛玻璃模式 */
  glass?: boolean
  /** hover 上浮 */
  hoverable?: boolean
}

/** 卡片：四层阴影 + hover 上浮 + 边框高亮（视觉层次系统的 rest/hover 层） */
export function Card({ children, glass, hoverable, className, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        glass ? 'glass' : 'card',
        hoverable && 'card-hover',
        'scrollbar-thin',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

/** 入场动效卡片（配合 stagger） */
export function MotionCard({
  children,
  className,
  index = 0,
}: {
  children?: ReactNode
  className?: string
  index?: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }}
      className={cn('card card-hover', className)}
    >
      {children}
    </motion.div>
  )
}
