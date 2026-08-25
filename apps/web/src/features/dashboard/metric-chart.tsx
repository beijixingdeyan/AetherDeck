import { useMemo } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { SeriesPoint } from '@aether/shared'

const METRIC_META: Record<
  string,
  { title: string; color: string; unit: string; format: 'number' | 'pct' }
> = {
  throughput: { title: '请求吞吐量', color: '#63c7ff', unit: 'req/s', format: 'number' },
  errorRate: { title: '错误率', color: '#f87171', unit: '%', format: 'pct' },
  latency: { title: 'P95 延迟', color: '#a78bfa', unit: 'ms', format: 'number' },
  activeUsers: { title: '在线用户', color: '#fbbf24', unit: '', format: 'number' },
}

export interface MetricChartProps {
  metric: string
  series: SeriesPoint[]
}

function fmt(ts: string): string {
  const d = new Date(ts)
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:00`
}

/** 指标趋势图：进场动画（Recharts 从 0 增长）+ 渐变面积 + 自定义 tooltip */
export function MetricChart({ metric, series }: MetricChartProps) {
  const meta = METRIC_META[metric] ?? METRIC_META.throughput!
  const data = useMemo(
    () =>
      series.map((p) => ({
        ts: fmt(p.ts),
        value: meta.format === 'pct' ? Math.round(p.value * 1000) / 10 : p.value,
      })),
    [series, meta.format],
  )

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`fill-${metric}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={meta.color} stopOpacity={0.32} />
              <stop offset="100%" stopColor={meta.color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 6" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="ts"
            tick={{ fill: 'var(--text-faint)', fontSize: 11 }}
            axisLine={{ stroke: 'var(--border)' }}
            tickLine={false}
            minTickGap={48}
          />
          <YAxis
            tick={{ fill: 'var(--text-faint)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={52}
            domain={['auto', 'auto']}
          />
          <Tooltip
            cursor={{ stroke: 'var(--border-strong)', strokeDasharray: '4 4' }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null
              return (
                <div className="chart-tooltip">
                  <p className="mb-1 text-[11px] font-medium text-muted">{label}</p>
                  <p className="text-sm font-bold" style={{ color: meta.color }}>
                    {(payload[0]?.value as number)?.toLocaleString('zh-CN')} {meta.unit}
                  </p>
                </div>
              )
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={meta.color}
            strokeWidth={2}
            fill={`url(#fill-${metric})`}
            animationDuration={900}
            animationEasing="ease-out"
            dot={false}
            activeDot={{ r: 4, fill: meta.color, strokeWidth: 2, stroke: 'var(--surface)' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
