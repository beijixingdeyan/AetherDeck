import {
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts'
import { useMemo } from 'react'

import type { AiQueryResult } from '@aether/shared'

const PALETTE = [
  'var(--primary)',
  'var(--accent)',
  'var(--warning)',
  'var(--info)',
  'var(--danger)',
  '#f472b6',
]

/** 按引擎建议的 chartType 渲染结果图表 */
export function ResultChart({ result }: { result: AiQueryResult }) {
  const data = useMemo(() => {
    // rows: [ { bucket|severity|source|metric, value }, ... ]
    return result.rows.map((r, i) => {
      const labelKey = (result.columns.find((c) => c !== 'value') ?? 'label') as string
      return { name: String(r[labelKey] ?? `#${i + 1}`), value: Number(r.value ?? 0) }
    })
  }, [result])

  if (data.length === 0) return null
  const chart = (
    <ResponsiveContainer width="100%" height={240}>
      {result.chartType === 'pie' ? (
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={3}
            strokeWidth={0}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={PALETTE[i % PALETTE.length]!} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip />} />
        </PieChart>
      ) : result.chartType === 'bar' ? (
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 6" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: 'var(--text-faint)', fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: 'var(--border)' }}
          />
          <YAxis
            tick={{ fill: 'var(--text-faint)', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={52}
          />
          <Tooltip content={<ChartTooltip />} />
          <Bar
            dataKey="value"
            fill="var(--primary)"
            radius={[5, 5, 0, 0]}
            animationDuration={800}
          />
        </BarChart>
      ) : (
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 6" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: 'var(--text-faint)', fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: 'var(--border)' }}
            minTickGap={40}
          />
          <YAxis
            tick={{ fill: 'var(--text-faint)', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={52}
          />
          <Tooltip content={<ChartTooltip />} />
          <Line
            type="monotone"
            dataKey="value"
            stroke="var(--primary)"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
            animationDuration={900}
          />
        </LineChart>
      )}
    </ResponsiveContainer>
  )

  return (
    <div className="rounded-xl border border-line bg-surface p-2">
      <div className="mb-1 flex items-center justify-between px-2 pt-1">
        <span className="text-xs font-medium text-faint">可视化预览（{result.chartType}）</span>
        <span className="text-xs text-faint">
          共 {result.columns.length} 列 · {result.rows.length} 行
        </span>
      </div>
      {chart}
    </div>
  )
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ value: number | string; payload?: { name: string } }>
  label?: string
}) {
  if (!active || !payload?.length) return null
  const item = payload[0]
  return (
    <div className="chart-tooltip">
      <p className="text-[11px] font-medium text-muted">{label ?? item?.payload?.name}</p>
      <p className="text-sm font-bold text-foreground">{String(item?.value ?? '')}</p>
    </div>
  )
}
