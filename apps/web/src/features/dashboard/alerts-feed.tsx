import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router'
import { useAlerts } from '@/lib/queries'
import { SeverityBadge, StatusBadge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import { timeAgo } from '@/lib/format'
import { fadeIn } from '@/lib/motion'

/** 告警实时流：最新告警卡片（SSE 推送时 Toast 告警 + 列表 AnimatePresence 滑入） */
export function AlertsFeed() {
  const { data, isLoading } = useAlerts({
    page: 1,
    pageSize: 5,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  })
  const alerts = data?.data ?? []

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-16 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2.5">
      <AnimatePresence initial={false}>
        {alerts.map((alert) => (
          <motion.div
            key={alert.id}
            layout
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="card flex items-center gap-3 p-3"
          >
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center gap-2">
                <SeverityBadge severity={alert.severity} />
                <span className="truncate text-sm font-medium text-foreground">{alert.title}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-faint">
                <StatusBadge status={alert.status} />
                <span>{alert.source}</span>
                <span>·</span>
                <span>{timeAgo(alert.createdAt)}</span>
              </div>
            </div>
            {alert.owner && <Avatar name={alert.owner} size="sm" />}
          </motion.div>
        ))}
      </AnimatePresence>
      <Link to="/monitoring" className="mt-1 text-center text-xs text-primary hover:underline">
        查看全部告警 →
      </Link>
    </div>
  )
}

/** 系统健康列表（状态点脉冲动画） */
export function SystemHealthList({
  systems,
}: {
  systems: Array<{ name: string; status: string; latencyMs: number; errorRate: number }>
}) {
  return (
    <div className="flex flex-col gap-2">
      {systems.map((s, i) => {
        const statusColor =
          s.status === 'healthy'
            ? 'var(--success)'
            : s.status === 'degraded'
              ? 'var(--warning)'
              : 'var(--danger)'
        return (
          <motion.div
            key={s.name}
            variants={fadeIn}
            initial="hidden"
            animate="show"
            transition={{ delay: i * 0.05 }}
            className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5"
          >
            <span className="status-dot pulse-dot" style={{ background: statusColor }} />
            <span className="min-w-0 flex-1 truncate font-mono text-sm text-foreground">
              {s.name}
            </span>
            <span className="text-xs text-faint tabular-nums">{s.latencyMs}ms</span>
            <span className="w-20 text-right text-xs tabular-nums" style={{ color: statusColor }}>
              {s.status === 'healthy' ? '健康' : s.status === 'degraded' ? '降级' : '宕机'}
            </span>
          </motion.div>
        )
      })}
    </div>
  )
}
