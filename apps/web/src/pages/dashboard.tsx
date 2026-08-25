import { useState } from 'react'
import { BellRing, ServerCog, TrendingUp } from 'lucide-react'
import { PageMotion } from '@/components/layout/app-shell'
import { AlertsFeed, SystemHealthList } from '@/features/dashboard/alerts-feed'
import { KpiCard } from '@/features/dashboard/kpi-card'
import { MetricChart } from '@/features/dashboard/metric-chart'
import { MotionCard, Card } from '@/components/ui/card'
import { Tabs } from '@/components/ui/tabs'
import { KpiSkeleton, SkeletonText } from '@/components/ui/skeleton'
import { useDashboard } from '@/lib/queries'
import { useAuthStore } from '@/stores/auth'

const METRIC_TABS = [
  { id: 'throughput', label: '吞吐量' },
  { id: 'errorRate', label: '错误率' },
  { id: 'latency', label: '延迟' },
  { id: 'activeUsers', label: '在线用户' },
]

export function DashboardPage() {
  const { data, isLoading } = useDashboard()
  const [metric, setMetric] = useState('throughput')
  const user = useAuthStore((s) => s.user)

  return (
    <PageMotion>
      <div className="flex flex-col gap-5">
        {/* 页头 */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              您好，<span className="text-gradient">{user?.name}</span> 👋
            </h1>
            <p className="mt-1 text-sm text-muted">平台运行态势一目了然 · 数据每 60s 自动刷新</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-faint">
            <span className="status-dot pulse-dot" style={{ background: 'var(--success)' }} />
            {data ? new Date(data.generatedAt).toLocaleTimeString('zh-CN') : '--'} 更新
          </div>
        </div>

        {/* KPI 卡片（组件 A） */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <KpiSkeleton key={i} />)
            : data?.kpis.map((kpi, i) => <KpiCard key={kpi.id} kpi={kpi} index={i} />)}
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          {/* 图表（Recharts 入场动画） */}
          <MotionCard className="xl:col-span-2 p-5">
            <div className="mb-4 flex items-center gap-2">
              <TrendingUp size={18} className="text-primary" />
              <h2 className="text-base font-semibold text-foreground">核心指标趋势</h2>
            </div>
            <Tabs
              items={METRIC_TABS}
              value={metric}
              onValueChange={setMetric}
              contentClassName="pt-2"
            >
              {isLoading ? (
                <SkeletonText lines={3} className="mt-4" />
              ) : (
                <MetricChart metric={metric} series={data?.series[metric] ?? []} />
              )}
            </Tabs>
          </MotionCard>

          {/* 实时告警流 */}
          <MotionCard className="p-5" index={1}>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BellRing size={18} className="text-primary" />
                <h2 className="text-base font-semibold text-foreground">实时告警</h2>
              </div>
              <span className="rounded-full bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger">
                LIVE
              </span>
            </div>
            <AlertsFeed />
          </MotionCard>
        </div>

        {/* 系统健康 */}
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <ServerCog size={18} className="text-primary" />
            <h2 className="text-base font-semibold text-foreground">服务健康</h2>
            <span className="ml-auto text-xs text-faint">复用同一 Store，与 API 侧一致</span>
          </div>
          {isLoading ? (
            <SkeletonText lines={4} />
          ) : (
            <SystemHealthList systems={data?.systems ?? []} />
          )}
        </Card>
      </div>
    </PageMotion>
  )
}
