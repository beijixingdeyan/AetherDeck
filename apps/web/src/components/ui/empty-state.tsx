import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface EmptyStateProps {
  title: string
  description?: string
  action?: ReactNode
  className?: string
  /** 插画变体 */
  variant?: 'search' | 'inbox' | 'chart' | 'shield'
}

/** 空状态：插画 + 微动画（floaty），而非纯文字 */
export function EmptyState({
  title,
  description,
  action,
  className,
  variant = 'search',
}: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={cn('flex flex-col items-center justify-center gap-3 py-14 text-center', className)}
    >
      <div className="floaty text-faint">{iconFor(variant)}</div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      {description && <p className="max-w-xs text-sm text-faint">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </motion.div>
  )
}

function iconFor(variant: NonNullable<EmptyStateProps['variant']>) {
  const common = {
    width: 84,
    height: 84,
    viewBox: '0 0 84 84',
    fill: 'none',
  }
  const stroke = 'currentColor'
  const strokeWidth = 2.4
  switch (variant) {
    case 'inbox':
      return (
        <svg
          {...common}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 30 22 18h40l8 12v28a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6V30Z" />
          <path d="M14 32h18a8 8 0 0 0 16 0h22" fill="var(--primary-soft)" />
        </svg>
      )
    case 'chart':
      return (
        <svg {...common} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round">
          <rect x="14" y="14" width="56" height="56" rx="10" />
          <path d="M28 52v-10M42 52V30M56 52v-16" />
          <circle cx="56" cy="36" r="3" fill="var(--primary)" stroke="none" />
        </svg>
      )
    case 'shield':
      return (
        <svg
          {...common}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M42 12 20 21v18c0 14 8 23 22 31 14-8 22-17 22-31V21L42 12Z" />
          <path d="m32 42 7 7 14-15" />
        </svg>
      )
    default:
      return (
        <svg
          {...common}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="36" cy="36" r="17" />
          <path d="M58 58 49 49" />
          <path d="M32 36h8M36 32v8" />
        </svg>
      )
  }
}
