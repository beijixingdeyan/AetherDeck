import { motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { KIND_META } from './node-types'
import { cn } from '@/lib/cn'

import type { NodeKind } from '@aether/shared'

export const ALL_KINDS = Object.keys(KIND_META) as NodeKind[]

export function NodePalette({ onAdd }: { onAdd: (kind: NodeKind) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-xs font-medium text-faint">节点库（点击添加）</p>
      {ALL_KINDS.map((kind) => {
        const meta = KIND_META[kind]
        const Icon = meta.icon
        return (
          <motion.button
            key={kind}
            whileTap={{ scale: 0.95 }}
            whileHover={{ scale: 1.02 }}
            onClick={() => onAdd(kind)}
            className="focus-ring flex w-full items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:border-primary/50"
          >
            <span
              className="flex h-8 w-8 flex-none items-center justify-center rounded-lg"
              style={{
                background: 'color-mix(in oklch, ' + meta.color + ' 16%, transparent)',
                color: meta.color,
              }}
            >
              <Icon size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-foreground">{meta.label}</span>
              <span className={cn('block truncate text-[11px] text-faint')}>
                {meta.description}
              </span>
            </span>
            <Plus size={14} className="text-faint" />
          </motion.button>
        )
      })}
    </div>
  )
}
