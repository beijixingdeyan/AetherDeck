import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Database, Search, SlidersHorizontal } from 'lucide-react'
import { PageMotion } from '@/components/layout/app-shell'
import { Badge, SeverityBadge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Drawer } from '@/components/ui/drawer'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { VirtualList } from '@/components/ui/virtual-list'
import { useAlerts, useUpdateAlert } from '@/lib/queries'
import { useSse } from '@/lib/useSse'
import { fmtNumber, timeAgo } from '@/lib/format'
import { toast } from '@/stores/toast'
import { useAuthStore } from '@/stores/auth'

import type { Alert } from '@aether/shared'

function canUpdate(): boolean {
  const role = useAuthStore.getState().user?.role
  return role === 'admin' || role === 'operator'
}

/** 告警中心：虚拟滚动大表（5000+ 行演示）+ SSE 实时 + 详情抽屉 */
export function MonitoringPage() {
  const [filters, setFilters] = useState({ severity: '', status: '', search: '' })
  const [massive, setMassive] = useState(false)
  const [selected, setSelected] = useState<Alert | null>(null)
  const updateAlert = useUpdateAlert()
  const { connected } = useSse()

  const { data, isLoading } = useAlerts({
    page: 1,
    pageSize: 100,
    severity: filters.severity || undefined,
    status: filters.status || undefined,
    search: filters.search || undefined,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  })

  const real = useMemo(() => data?.data ?? ([] as Alert[]), [data])

  // 海量数据演示：将真实告警扩展至 5000 行（仅本地渲染，验证虚拟滚动性能）
  const rows: Alert[] = useMemo(() => {
    if (!massive || real.length === 0) return real
    const out: Alert[] = []
    for (let i = 0; i < 5000; i++) {
      const base = real[i % real.length]!
      out.push({
        ...base,
        id: `${base.id}_v${i}`,
        createdAt: new Date(Date.now() - i * 64_000).toISOString(),
        title: i === 42 ? '【演示】缓存命中率骤降（第 5000 行虚拟滚动演示）' : base.title,
      })
    }
    return out
  }, [massive, real])

  const act = (id: string, status: Alert['status']) => {
    updateAlert.mutate(
      { id, status },
      {
        onSuccess: () => toast.success(status === 'resolved' ? '已解决' : '已确认', id),
        onError: (e) => toast.error('更新失败', e.message),
      },
    )
    setSelected(null)
  }

  const ROW_H = 52

  return (
    <PageMotion>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground">
            <span className="text-gradient">实时告警中心</span>
          </h1>
          <p className="mt-1 text-sm text-muted">
            大数据虚拟滚动表格 · SSE 实时推送 · 行级数据权限
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${connected ? 'bg-success-soft text-success' : 'bg-surface-3 text-muted'}`}
        >
          <span
            className="status-dot pulse-dot"
            style={{ background: connected ? 'var(--success)' : 'var(--text-faint)' }}
          />
          {connected ? '实时连接' : '重连中'}
        </span>
      </div>

      <Card className="mb-4 flex flex-col gap-3 p-4 md:flex-row md:items-end">
        <div className="flex flex-wrap items-end gap-3">
          <Select
            className="w-36"
            label="级别"
            value={filters.severity}
            onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value }))}
            options={[
              { value: '', label: '全部' },
              { value: 'critical', label: '严重' },
              { value: 'high', label: '高' },
              { value: 'medium', label: '中' },
              { value: 'low', label: '低' },
            ]}
          />
          <Select
            className="w-36"
            label="状态"
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            options={[
              { value: '', label: '全部' },
              { value: 'open', label: '待处理' },
              { value: 'acknowledged', label: '已确认' },
              { value: 'resolved', label: '已解决' },
              { value: 'suppressed', label: '已静默' },
            ]}
          />
          <Input
            className="w-56"
            label="搜索"
            placeholder="标题 / 来源 / 标签"
            leading={<Search size={14} />}
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          />
        </div>
        <div className="ml-auto flex items-center gap-3 pb-1">
          <span className="flex items-center gap-1.5 text-xs text-faint">
            <SlidersHorizontal size={13} />
            虚拟滚动演示
          </span>
          <Switch checked={massive} onCheckedChange={setMassive} label="5000 行模式" />
        </div>
      </Card>

      <Card className="overflow-hidden">
        {/* 表头 */}
        <div className="grid grid-cols-[150px_1fr_130px_90px] items-center gap-3 border-b border-line px-4 py-2.5 text-xs font-semibold tracking-wide text-muted">
          <span>创建时间</span>
          <span>告警内容</span>
          <span>级别</span>
          <span className="text-right">状态</span>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-2 p-4">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-[44px] w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <VirtualList
            items={rows}
            rowHeight={ROW_H}
            height={540}
            rowKey={(a) => a.id}
            renderRow={(alert) => (
              <div
                onClick={() => setSelected(alert)}
                className={`grid h-full grid-cols-[150px_1fr_130px_90px] cursor-pointer items-center gap-3 border-b border-line/50 px-4 transition-colors hover:bg-primary-soft/40 ${massive && alert.title.startsWith('【演示】') ? 'bg-warning-soft/30' : ''}`}
              >
                <span className="text-xs text-faint tabular-nums">{timeAgo(alert.createdAt)}</span>
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm text-foreground">{alert.title}</span>
                  {alert.tags && alert.tags.length > 0 && (
                    <span className="hidden gap-1 lg:flex">
                      {alert.tags.slice(0, 2).map((t) => (
                        <Badge key={t} tone="neutral" className="px-1.5 py-0 text-[10px]">
                          {t}
                        </Badge>
                      ))}
                    </span>
                  )}
                </span>
                <SeverityBadge severity={alert.severity} />
                <span className="flex items-center justify-end gap-2">
                  <StatusBadge status={alert.status} />
                  {canUpdate() && (
                    <span
                      role="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        act(alert.id, alert.status === 'open' ? 'acknowledged' : 'resolved')
                      }}
                      className="rounded-md px-2 py-1 text-[11px] text-primary hover:bg-primary-soft"
                    >
                      {alert.status === 'open'
                        ? '确认'
                        : alert.status === 'acknowledged'
                          ? '解决'
                          : '恢复'}
                    </span>
                  )}
                </span>
              </div>
            )}
          />
        )}
        <div className="flex items-center gap-2 border-t border-line px-4 py-2.5 text-xs text-faint">
          <Database size={13} />
          {massive
            ? `虚拟渲染 5000 行（仅窗口内 ~${Math.ceil(540 / 52) + 16} 行挂载）`
            : `共 ${fmtNumber(real.length)} 条（API 分页 100/页）`}
        </div>
      </Card>

      {/* 详情抽屉 */}
      <Drawer open={!!selected} onClose={() => setSelected(null)} title="告警详情" width={420}>
        <AnimatePresence mode="wait">
          {selected && (
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-4"
            >
              <div className="flex items-center gap-2">
                <SeverityBadge severity={selected.severity} />
                <StatusBadge status={selected.status} />
              </div>
              <h3 className="text-base font-semibold text-foreground">{selected.title}</h3>
              <p className="text-sm leading-relaxed text-muted">{selected.description}</p>

              <div className="card flex flex-col gap-2 p-4 text-sm">
                <Row k="告警 ID" v={selected.id} />
                <Row k="来源系统" v={selected.source} />
                <Row k="创建时间" v={new Date(selected.createdAt).toLocaleString('zh-CN')} />
                <Row k="更新时间" v={new Date(selected.updatedAt).toLocaleString('zh-CN')} />
                <Row k="负责人" v={selected.owner ?? '未指派'} />
                <Row k="标签" v={selected.tags.join(' / ')} />
              </div>

              {canUpdate() ? (
                <div className="flex gap-2">
                  {selected.status !== 'resolved' && (
                    <Button
                      variant={selected.status === 'open' ? 'primary' : 'secondary'}
                      onClick={() =>
                        act(selected.id, selected.status === 'open' ? 'acknowledged' : 'resolved')
                      }
                    >
                      {selected.status === 'open' ? '确认处理' : '标记解决'}
                    </Button>
                  )}
                  <Button variant="ghost" onClick={() => act(selected.id, 'suppressed')}>
                    静默 24h
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-faint">当前角色无处置权限（需 alerts:update）</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </Drawer>
    </PageMotion>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="flex-none text-faint">{k}</span>
      <span className="min-w-0 truncate text-right text-foreground">{v}</span>
    </div>
  )
}
