import { motion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { cn } from '@/lib/cn'
import { fmtDelta } from '@/lib/format'

export interface TrendArrowProps {
  delta: number
  /** 语义：指标上升是否利好（如错误率上升=坏） */
  invert?: boolean
  className?: string
}

/** KPI 趋势箭头：动画 + 颜色渐变过渡 */
export function TrendArrow({ delta, invert = false, className }: TrendArrowProps) {
  const up = delta > 0.0005
  const down = delta < -0.0005
  const good = invert ? down || !up : up
  const color = up || down ? (good ? 'var(--success)' : 'var(--danger)') : 'var(--text-faint)'

  return (
    <motion.span
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn('inline-flex items-center gap-0.5 text-xs font-medium', className)}
      style={{ color }}
    >
      {up ? (
        <motion.span
          initial={{ y: 4, opacity: 0 }}
          animate={{ y: [4, 0, -2, 0], opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.55 }}
        >
          <ArrowUpRight size={14} />
        </motion.span>
      ) : down ? (
        <motion.span
          initial={{ y: -4, opacity: 0 }}
          animate={{ y: [-4, 0, 2, 0], opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.55 }}
        >
          <ArrowDownRight size={14} />
        </motion.span>
      ) : (
        <Minus size={14} />
      )}
      {fmtDelta(delta)}
      <span className="opacity-70">环比</span>
    </motion.span>
  )
}
