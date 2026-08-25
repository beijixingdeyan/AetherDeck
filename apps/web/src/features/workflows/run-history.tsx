import { AnimatePresence, motion } from 'framer-motion'
import { CircleCheck, CircleX, Loader2 } from 'lucide-react'
import { timeAgo } from '@/lib/format'
import { cn } from '@/lib/cn'

import type { WorkflowRun } from '@aether/shared'

/** 执行历史：运行状态徽章 + trace 摘要 */
export function RunHistory({
  runs,
  onSelect,
  activeRunId,
}: {
  runs: WorkflowRun[]
  onSelect: (r: WorkflowRun) => void
  activeRunId?: string
}) {
  if (runs.length === 0) {
    return <p className="py-8 text-center text-xs text-faint">尚无执行记录，点击「执行」开始运行</p>
  }
  return (
    <div className="flex flex-col gap-2">
      <AnimatePresence initial={false}>
        {runs.map((r) => (
          <motion.button
            key={r.id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => onSelect(r)}
            className={cn(
              'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors',
              activeRunId === r.id
                ? 'border-primary/60 bg-primary-soft/60'
                : 'border-line bg-surface hover:border-line-strong',
            )}
          >
            {r.status === 'success' ? (
              <CircleCheck size={16} className="flex-none text-success" />
            ) : r.status === 'failed' ? (
              <CircleX size={16} className="flex-none text-danger" />
            ) : (
              <Loader2 size={16} className="flex-none animate-spin text-info" />
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium text-foreground">{r.id}</span>
              <span className="block text-[11px] text-faint">
                {timeAgo(r.startedAt)} ·{' '}
                {r.finishedAt
                  ? `${Math.max(1, (new Date(r.finishedAt).getTime() - new Date(r.startedAt).getTime()) / 1000).toFixed(0)}s`
                  : '运行中'}
              </span>
            </span>
            {r.currentNode && (
              <span className="rounded bg-danger-soft px-1.5 py-0.5 text-[10px] text-danger">
                失败于 {r.currentNode}
              </span>
            )}
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  )
}
