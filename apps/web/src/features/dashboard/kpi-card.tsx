import { motion } from 'framer-motion'
import { Card } from '@/components/ui/card'
import { CountUp } from '@/components/anim/count-up'
import { TrendArrow } from '@/components/anim/trend-arrow'
import { Sparkline } from '@/components/anim/sparkline'

import type { KpiDefinition } from '@aether/shared'

/** 判断指标上升是否利好（错误率/延迟上升 = 坏） */
function isGoodWhenUp(id: string): boolean {
  return id !== 'errorRate' && id !== 'latency'
}

/**
 * 组件 A：带 Framer Motion 动画的 Dashboard KPI 卡片。
 * - 挂载 stagger 入场（上浮淡入）
 * - 数字计数滚动（CountUp）
 * - 趋势箭头弹跳动画 + 语义色渐变
 * - 迷你趋势图 SVG 描边入场
 * - hover 上浮 + 阴影加深（视觉层次 rest→hover）
 */
export function KpiCard({ kpi, index }: { kpi: KpiDefinition; index: number }) {
  const good = isGoodWhenUp(kpi.id)
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 * index, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      data-testid={`kpi-card-${kpi.id}`}
    >
      <Card hoverable className="group flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-muted transition-colors group-hover:text-foreground">
            {kpi.title}
          </span>
          <span className="status-dot pulse-dot" style={{ background: kpi.color }} />
        </div>
        <div className="flex items-baseline gap-2">
          <CountUp
            value={kpi.value}
            delay={0.1 * index}
            className="text-[2rem] leading-none font-bold tabular-nums text-foreground"
            data-testid={`kpi-value-${kpi.id}`}
          />
          <span className="text-sm text-faint">{kpi.unit}</span>
        </div>
        <TrendArrow delta={kpi.delta} invert={!good} />
        <Sparkline data={kpi.spark} color={kpi.color} />
      </Card>
    </motion.div>
  )
}
