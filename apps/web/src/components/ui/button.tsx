import { motion } from 'framer-motion'
import type { HTMLMotionProps } from 'framer-motion'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
type Size = 'sm' | 'md' | 'lg' | 'icon'

const variants: Record<Variant, string> = {
  primary:
    'bg-primary text-white hover:bg-primary-strong shadow-[var(--shadow-1)] hover:shadow-[var(--shadow-2)]',
  secondary:
    'bg-surface-2 text-foreground border border-line hover:bg-surface-3 hover:border-line-strong',
  ghost: 'text-foreground hover:bg-surface-2',
  danger: 'bg-danger text-white hover:brightness-110 shadow-[var(--shadow-1)]',
  outline:
    'border border-line-strong text-foreground hover:border-primary hover:text-primary bg-transparent',
}

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-sm gap-2',
  icon: 'h-9 w-9',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  full?: boolean
  children?: ReactNode
}

/** 按钮：按压缩放 + 点击发光反馈（btn-press 类） */
export function Button({
  variant = 'primary',
  size = 'md',
  full,
  className,
  children,
  type = 'button',
  disabled,
  onDrag: _onDrag,
  onDragEnd: _onDragEnd,
  onDragStart: _onDragStart,
  ...rest
}: ButtonProps) {
  return (
    <motion.button
      whileTap={disabled ? undefined : { scale: 0.96 }}
      type={type}
      disabled={disabled}
      className={cn(
        'btn-press focus-ring inline-flex items-center justify-center rounded-lg font-medium select-none',
        'disabled:opacity-45 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        full && 'w-full',
        className,
      )}
      {...(rest as HTMLMotionProps<'button'>)}
    >
      {children}
    </motion.button>
  )
}
