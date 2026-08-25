import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, TriangleAlert, X, XCircle } from 'lucide-react'
import { slideInRight } from '@/lib/motion'
import { useToastStore } from '@/stores/toast'
import type { ToastItem } from '@/stores/toast'

const icons = {
  success: { Icon: CheckCircle2, color: 'var(--success)' },
  error: { Icon: XCircle, color: 'var(--danger)' },
  warning: { Icon: TriangleAlert, color: 'var(--warning)' },
  info: { Icon: Info, color: 'var(--info)' },
}

/** Toast 视口：从边缘滑入 + 进度条收缩 + 自动向上收起 */
export function ToastViewport() {
  const toasts = useToastStore((s) => s.toasts)
  const dismiss = useToastStore((s) => s.dismiss)
  return (
    <div className="pointer-events-none fixed top-4 right-4 z-[80] flex w-[min(380px,92vw)] flex-col gap-2.5">
      <AnimatePresence>
        {toasts.map((t) => (
          <ToastItemView key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
        ))}
      </AnimatePresence>
    </div>
  )
}

function ToastItemView({ toast: t, onDismiss }: { toast: ToastItem; onDismiss: () => void }) {
  const { Icon, color } = icons[t.kind]
  return (
    <motion.div
      layout
      variants={slideInRight}
      initial="hidden"
      animate="show"
      exit={{ opacity: 0, y: -24, height: 0, marginBottom: 0, transition: { duration: 0.3 } }}
      className="glass-strong pointer-events-auto relative overflow-hidden rounded-xl border p-3.5 shadow-[var(--shadow-2)]"
    >
      <div className="flex items-start gap-3">
        <Icon size={18} className="mt-0.5 flex-none" style={{ color }} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">{t.title}</p>
          {t.description && <p className="mt-0.5 text-xs text-muted">{t.description}</p>}
        </div>
        <button
          onClick={onDismiss}
          className="focus-ring rounded p-0.5 text-faint hover:text-foreground"
        >
          <X size={14} />
        </button>
      </div>
      {t.duration > 0 && (
        <motion.div
          className="absolute bottom-0 left-0 h-0.5"
          style={{ background: color, width: '100%' }}
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: t.duration / 1000, ease: 'linear' }}
          // transform-origin 左对齐收缩
        />
      )}
    </motion.div>
  )
}
