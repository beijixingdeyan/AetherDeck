import { motion } from 'framer-motion'
import { CheckCircle2, Sparkles, TriangleAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { RingProgress } from '@/components/ui/progress'
import { ResultChart } from './result-chart'
import { fadeUp } from '@/lib/motion'

import type { AiQueryResult } from '@aether/shared'

/** AI 查询结果视图：解释 / SQL / 图表 / 表格 / 异常标注 */
export function ResultView({ result }: { result: AiQueryResult }) {
  const hasAnomaly = result.anomalyHit && result.anomalies && result.anomalies.length > 0
  return (
    <motion.div
      data-testid="ai-result"
      key={result.id}
      variants={fadeUp}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-4"
    >
      {/* 顶部：解释 + 置信度 */}
      <div className="card flex items-center gap-4 p-4">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <Badge tone="primary" dot>
              AI 解析
            </Badge>
            <span className="text-xs text-faint">置信度</span>
          </div>
          <p className="text-sm leading-relaxed text-foreground">{result.explanation}</p>
        </div>
        <div className="flex-none text-center">
          <RingProgress
            value={result.confidence}
            label={`${Math.round(result.confidence * 100)}%`}
            color="var(--success)"
          />
        </div>
      </div>

      {/* SQL */}
      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
          <Sparkles size={14} className="text-primary" />
          <span className="text-xs font-medium text-muted">生成的 SQL</span>
        </div>
        <pre className="scrollbar-thin overflow-x-auto bg-surface-2 p-4 font-mono text-[12.5px] leading-relaxed text-muted">
          {result.sql}
        </pre>
      </div>

      {/* 异常检测标注 */}
      {hasAnomaly && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="card border-warning/40 p-4"
        >
          <div className="mb-2 flex items-center gap-2">
            <TriangleAlert size={16} className="text-warning" />
            <span className="text-sm font-semibold text-foreground">3σ 异常检测命中</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {result.anomalies?.map((a) => (
              <div key={a.label} className="rounded-lg bg-warning-soft/60 px-3 py-2 text-xs">
                <span className="font-medium text-foreground">{a.label}</span>
                <span className="ml-2 text-muted">
                  观测值 <b className="text-warning">{a.value}</b> vs 阈值 {a.threshold}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* 图表或表格 */}
      {result.chartType !== 'table' ? (
        <ResultChart result={result} />
      ) : (
        <div className="card overflow-x-auto scrollbar-thin">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                {result.columns.map((c) => (
                  <th key={c} className="px-4 py-2.5 text-xs font-semibold text-muted">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.rows.map((r, i) => (
                <tr key={i} className="row-hover border-b border-line/50 last:border-0">
                  {result.columns.map((c) => (
                    <td key={c} className="px-4 py-2.5 text-foreground tabular-nums">
                      {String(r[c] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-faint">
        <CheckCircle2 size={13} className="text-success" />
        执行于 {new Date(result.executedAt).toLocaleTimeString('zh-CN')} · 结果由本地聚合引擎物化
      </div>
    </motion.div>
  )
}
