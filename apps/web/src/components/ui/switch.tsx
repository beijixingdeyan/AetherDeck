import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'
import { SPRING } from '@/lib/motion'

export interface SwitchProps {
  checked: boolean
  onCheckedChange: (v: boolean) => void
  label?: string
  description?: string
  disabled?: boolean
}

/** 开关：弹性弹簧动画（spring physics） */
export function Switch({ checked, onCheckedChange, label, description, disabled }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'group flex w-full items-center justify-between gap-3 rounded-lg px-1 py-1 text-left disabled:opacity-45',
      )}
    >
      {(label || description) && (
        <span className="flex flex-col">
          {label && <span className="text-sm font-medium text-foreground">{label}</span>}
          {description && <span className="text-xs text-faint">{description}</span>}
        </span>
      )}
      <motion.span
        animate={{ backgroundColor: checked ? 'var(--primary)' : 'var(--surface-3)' }}
        transition={{ duration: 0.22 }}
        className={cn(
          'relative h-6 w-11 flex-none rounded-full border border-line',
          checked && 'border-transparent',
        )}
      >
        <motion.span
          layout
          transition={SPRING}
          className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-[var(--shadow-1)]"
          style={{ x: checked ? 20 : 0 }}
        />
      </motion.span>
    </button>
  )
}
