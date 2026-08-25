/**
 * AI 原生分析引擎。
 *
 * 设计：可插拔「数据提供者 + 推理引擎」——
 *   - 默认：内置本地规则引擎（零密钥、零网络，开箱即演示）；
 *   - 可选：配置 AI_PROVIDER_URL / AI_PROVIDER_API_KEY 后，
 *     将自然语言交给 OpenAI 兼容端点做意图解析（JSON 模式），
 *     再由本地数据层物化为真实聚合结果。
 *   任一外部调用失败都会自动回退本地引擎，保证功能可用性。
 */
import type { AiQueryResult } from '@aether/shared'
import type { Store } from './db/store.js'
import { config } from './config.js'

export type DatasetKey = 'throughput' | 'errorRate' | 'latency' | 'activeUsers' | 'alerts'

export type AggFn = 'avg' | 'sum' | 'max' | 'count'

export interface IntentPlan {
  dataset: DatasetKey
  agg: AggFn
  groupBy: 'hour' | 'day' | 'severity' | 'source' | 'none'
  orderBy: 'value' | 'time' | 'name'
  orderDir: 'asc' | 'desc'
  limit: number
  anomaly: boolean
  sql: string
  confidence: number
  explanation: string
}

const DATASET_HINTS: Array<readonly [DatasetKey, string[]]> = [
  ['throughput', ['吞吐', '请求量', 'throughput', 'qps', '流量']],
  ['errorRate', ['错误率', '失败率', 'error', '异常率']],
  ['latency', ['延迟', '耗时', 'latency', '响应时间']],
  ['activeUsers', ['用户', '在线', '活跃', 'users']],
  ['alerts', ['告警', '警报', 'alert', '报警', '事件']],
]

const AGG_HINTS: Array<readonly [AggFn, string[]]> = [
  ['count', ['多少个', '数量', '次数', 'count']],
  ['sum', ['总计', '总和', '总', 'sum']],
  ['max', ['最高', '最大', '峰值', 'max']],
  ['avg', ['平均', '均值', 'avg', '平均耗时']],
]

/** 意图解析（本地规则引擎核心，纯函数便于单测） */
export function classify(prompt: string): IntentPlan {
  const p = prompt.toLowerCase()
  let confidence = 0.35 // 基础置信度

  // 1) 数据集
  let dataset: DatasetKey = 'throughput'
  let hitScore = 0
  for (const [key, hints] of DATASET_HINTS) {
    const score = hints.reduce((acc, h) => acc + (p.includes(h) ? 1 : 0), 0)
    if (score > hitScore) {
      hitScore = score
      dataset = key
    }
  }
  if (hitScore > 0) confidence += 0.2

  // 2) 聚合
  let agg: AggFn = dataset === 'alerts' ? 'count' : 'avg'
  for (const [key, hints] of AGG_HINTS) {
    if (hints.some((h) => p.includes(h))) {
      agg = key
      confidence += 0.15
      break
    }
  }

  // 3) 分组
  let groupBy: IntentPlan['groupBy'] = 'none'
  if (p.includes('每天') || p.includes('按日') || p.includes('日期') || p.includes('每日')) {
    groupBy = 'day'
    confidence += 0.15
  } else if (p.includes('每小时') || p.includes('小时')) {
    groupBy = 'hour'
    confidence += 0.15
  } else if (p.includes('严重') || p.includes('级别') || p.includes('severity')) {
    groupBy = 'severity'
    confidence += 0.15
  } else if (p.includes('来源') || p.includes('系统') || p.includes('服务')) {
    groupBy = 'source'
    confidence += 0.1
  }

  // 4) 排序与 top
  let orderBy: IntentPlan['orderBy'] = 'time'
  let orderDir: IntentPlan['orderDir'] = 'desc'
  let limit = groupBy === 'none' ? 24 : 10
  if (p.includes('最高的') || p.includes('最大') || p.includes('最严重')) {
    orderBy = 'value'
    orderDir = 'desc'
    limit = 5
    confidence += 0.15
  } else if (p.includes('最低的') || p.includes('最小')) {
    orderBy = 'value'
    orderDir = 'asc'
    limit = 5
    confidence += 0.1
  } else if (p.includes('最近') || p.includes('最新') || p.includes('top')) {
    orderBy = 'time'
    orderDir = 'desc'
    confidence += 0.05
  }

  // 5) 异常检测
  const anomaly =
    p.includes('异常') || p.includes('波动') || p.includes('突增') || p.includes('异常检测')
  if (anomaly) confidence += 0.2

  // 6) 时间窗
  const windows: Array<[number, string[]]> = [
    [7, ['7 天', '一周', '7天', 'week']],
    [30, ['30 天', '一个月', '30天']],
    [1, ['昨天', '最近 1 天', '昨日']],
    [14, ['14 天', '两周', '14天']],
  ]
  const days = windows.find(([, hints]) => hints.some((h) => p.includes(h)))?.[0] ?? 7

  confidence = Math.min(0.98, Math.round(confidence * 100) / 100)

  const bucket =
    groupBy === 'hour'
      ? 'hour'
      : groupBy === 'day'
        ? 'day'
        : groupBy === 'severity'
          ? 'severity'
          : groupBy === 'source'
            ? 'source'
            : null
  const aggSql = agg === 'count' ? 'count(*)' : `${agg}(value)`
  const groupSql = bucket ? ` GROUP BY ${bucket}` : ''
  const orderSql =
    orderBy === 'value' ? ` ORDER BY "value" ${orderDir}` : ` ORDER BY ts ${orderDir}`
  const limitSql = ` LIMIT ${limit}`
  const sql = `-- 由 AetherDeck 本地引擎生成（可配置接入外部大模型）\nSELECT ${bucket ? `${bucket}, ` : ''}${aggSql} AS value\nFROM metrics\nWHERE metric = '${dataset}' AND ts >= now() - interval '${days} days'${groupSql}${orderSql}${limitSql}`

  const explanation = `将「${prompt}」解析为：数据集「${dataset}」、聚合「${agg}」、按「${groupBy}」分组、取前 ${limit} 条${anomaly ? '，并执行 3σ 异常检测' : ''}，时间窗最近 ${days} 天。`

  return {
    dataset,
    agg,
    groupBy,
    orderBy,
    orderDir,
    limit,
    anomaly,
    sql,
    confidence,
    explanation,
  }
}

class Engine {
  constructor(private store: Store) {}

  /** 物化：把意图计划变成真实数据行 */
  execute(
    plan: IntentPlan,
    prompt: string,
  ): Omit<AiQueryResult, 'id' | 'executedAt' | 'prompt' | 'explanation'> {
    void prompt
    const rows: Array<Record<string, string | number | boolean | null>> = []
    let columns: string[] = []
    const anomalies: Array<{ label: string; value: number; threshold: number }> = []

    if (plan.dataset === 'alerts') {
      const alerts = this.store.listAlerts()
      if (plan.groupBy === 'severity') {
        const counts = new Map<string, number>()
        for (const a of alerts) counts.set(a.severity, (counts.get(a.severity) ?? 0) + 1)
        for (const [sev, n] of [...counts.entries()]
          .sort((x, y) => y[1] - x[1])
          .slice(0, plan.limit)) {
          rows.push({ severity: sev, value: n })
        }
        columns = ['severity', 'value']
      } else if (plan.groupBy === 'source') {
        const counts = new Map<string, number>()
        for (const a of alerts) counts.set(a.source, (counts.get(a.source) ?? 0) + 1)
        for (const [src, n] of [...counts.entries()]
          .sort((x, y) => y[1] - x[1])
          .slice(0, plan.limit)) {
          rows.push({ source: src, value: n })
        }
        columns = ['source', 'value']
      } else {
        const open = alerts.filter((a) => a.status !== 'resolved').length
        rows.push({
          total: alerts.length,
          open,
          resolved: alerts.length - open,
          critical: alerts.filter((a) => a.severity === 'critical').length,
        })
        columns = ['total', 'open', 'resolved', 'critical']
      }
    } else {
      const points = this.store.series(plan.dataset)
      const bucketOf = (ts: string): string => {
        const d = new Date(ts)
        if (plan.groupBy === 'hour') return `${d.getHours().toString().padStart(2, '0')}:00`
        if (plan.groupBy === 'day') return d.toISOString().slice(5, 10)
        return 'value'
      }
      if (plan.groupBy !== 'none') {
        const buckets = new Map<string, number[]>()
        for (const pt of points) {
          const key = bucketOf(pt.ts)
          const arr = buckets.get(key) ?? []
          arr.push(pt.value)
          buckets.set(key, arr)
        }
        const reduced = [...buckets.entries()].map(([k, vals]) => ({
          label: k,
          value:
            plan.agg === 'avg'
              ? avg(vals)
              : plan.agg === 'max'
                ? Math.max(...vals)
                : plan.agg === 'sum'
                  ? sum(vals)
                  : vals.length,
        }))
        reduced.sort((a, b) =>
          plan.orderBy === 'value'
            ? plan.orderDir === 'asc'
              ? a.value - b.value
              : b.value - a.value
            : a.label < b.label
              ? -1
              : 1,
        )
        for (const r of reduced.slice(0, plan.limit))
          rows.push({ bucket: r.label, value: round(r.value) })
        columns = ['bucket', 'value']
      } else {
        // 整体统计行
        const vals = points.map((p) => p.value)
        const aggValue =
          plan.agg === 'avg'
            ? avg(vals)
            : plan.agg === 'max'
              ? Math.max(...vals)
              : plan.agg === 'count'
                ? vals.length
                : sum(vals)
        rows.push({ metric: plan.dataset, value: round(aggValue) })
        columns = ['metric', 'value']
      }

      if (plan.anomaly) {
        const vals = points.map((p) => p.value)
        const mean = avg(vals)
        const sigma = stddev(vals, mean)
        const threshold = sigma > 0.01 ? 2.6 : mean * 1.25
        for (let i = points.length - 1; i >= points.length - 48 && i >= 0; i--) {
          const pt = points[i]
          if (pt && Math.abs(pt.value - mean) > threshold) {
            const label = new Date(pt.ts).toISOString().slice(5, 16).replace('T', ' ')
            anomalies.push({
              label,
              value: round(pt.value),
              threshold: round(mean + (pt.value > mean ? threshold : -threshold)),
            })
            if (anomalies.length >= 3) break
          }
        }
      }
    }

    const chartType =
      plan.dataset === 'alerts' && plan.groupBy !== 'none'
        ? ('pie' as const)
        : plan.anomaly
          ? ('line' as const)
          : plan.agg === 'avg'
            ? ('area' as const)
            : ('bar' as const)

    return {
      sql: plan.sql,
      chartType,
      columns,
      rows,
      confidence: plan.confidence,
      anomalyHit: plan.anomaly,
      anomalies,
    }
  }

  /** 统一入口：本地引擎或外部 Provider（失败自动回退） */
  async analyze(
    prompt: string,
    dataset?: string,
  ): Promise<Omit<AiQueryResult, 'id' | 'executedAt' | 'prompt'>> {
    if (config.aiProviderUrl && config.aiProviderApiKey) {
      try {
        const external = await this.externalAnalyze(prompt)
        if (external)
          return {
            ...this.execute(external, prompt),
            explanation: external.explanation,
            sql: external.sql,
          }
      } catch {
        // 外部调用失败 → 回退本地引擎
      }
    }
    const plan = classify(prompt)
    // 显式指定数据集时覆盖
    if (
      dataset &&
      (['throughput', 'errorRate', 'latency', 'activeUsers', 'alerts'] as const).includes(
        dataset as DatasetKey,
      )
    ) {
      plan.dataset = dataset as DatasetKey
    }
    return { ...this.execute(plan, prompt), explanation: plan.explanation, sql: plan.sql }
  }

  /** OpenAI 兼容端点（JSON mode）—— 真实外部 LLM 集成点 */
  private async externalAnalyze(prompt: string): Promise<IntentPlan | null> {
    const body = {
      model: config.aiProviderModel,
      messages: [
        {
          role: 'system',
          content:
            '你是数据分析 SQL 生成器。根据用户的中文询问，仅输出 JSON：{"dataset":"throughput|errorRate|latency|activeUsers|alerts","agg":"avg|sum|max|count","groupBy":"hour|day|severity|source|none","orderBy":"value|time|name","orderDir":"asc|desc","limit":number,"anomaly":bool}',
        },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
    }
    const res = await fetch(config.aiProviderUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${config.aiProviderApiKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    })
    if (!res.ok) return null
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
    const content = data.choices?.[0]?.message?.content
    if (!content) return null
    const parsed = JSON.parse(content) as Partial<IntentPlan>
    const base = classify(prompt)
    return {
      dataset: (parsed.dataset ?? base.dataset) as DatasetKey,
      agg: (parsed.agg ?? base.agg) as AggFn,
      groupBy: (parsed.groupBy ?? base.groupBy) as IntentPlan['groupBy'],
      orderBy: (parsed.orderBy ?? base.orderBy) as IntentPlan['orderBy'],
      orderDir: (parsed.orderDir ?? base.orderDir) as 'asc' | 'desc',
      limit:
        typeof parsed.limit === 'number' ? Math.max(1, Math.min(100, parsed.limit)) : base.limit,
      anomaly: typeof parsed.anomaly === 'boolean' ? parsed.anomaly : base.anomaly,
      sql: `-- 由外部大模型（${config.aiProviderModel}）解析意图生成\nSELECT * FROM metrics WHERE metric='${parsed.dataset ?? base.dataset}' LIMIT ${parsed.limit ?? base.limit}`,
      confidence: 0.9,
      explanation: `外部模型将「${prompt}」解析为数据集「${parsed.dataset ?? base.dataset}」，聚合方式「${parsed.agg ?? base.agg}」。`,
    }
  }
}

/* ---------- 统计工具 ---------- */

function avg(vals: number[]): number {
  return vals.reduce((a, b) => a + b, 0) / (vals.length || 1)
}

function sum(vals: number[]): number {
  return vals.reduce((a, b) => a + b, 0)
}

function stddev(vals: number[], mean: number): number {
  if (vals.length < 2) return 0
  const variance = vals.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (vals.length - 1)
  return Math.sqrt(variance)
}

function round(v: number): number {
  return Math.round(v * 100) / 100
}

export function createEngine(store: Store): Engine {
  return new Engine(store)
}

export type AiEngine = Engine
