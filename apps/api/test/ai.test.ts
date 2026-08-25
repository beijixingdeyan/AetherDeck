import { describe, expect, it } from 'vitest'
import { classify } from '../src/ai.js'

describe('AI 意图解析引擎（本地规则）', () => {
  it('趋势类查询映射到正确数据集与时间聚合', () => {
    const plan = classify('过去 7 天请求吞吐量的每日趋势')
    expect(plan.dataset).toBe('throughput')
    expect(plan.groupBy).toBe('day')
    expect(plan.sql).toContain('throughput')
  })

  it('异常检测词触发 anomaly 标志', () => {
    const plan = classify('延迟指标最近一周有没有异常波动')
    expect(plan.dataset).toBe('latency')
    expect(plan.anomaly).toBe(true)
  })

  it('TOP-N 查询设置 value 降序', () => {
    const plan = classify('错误率最高的 5 个时段')
    expect(plan.dataset).toBe('errorRate')
    expect(plan.orderDir).toBe('desc')
    expect(plan.limit).toBe(5)
  })

  it('告警查询按严重级别分组', () => {
    const plan = classify('最近 30 天的告警按严重级别统计数量')
    expect(plan.dataset).toBe('alerts')
    expect(plan.agg).toBe('count')
    expect(plan.groupBy).toBe('severity')
  })

  it('置信度范围合法', () => {
    const plan = classify('任意无意义文本')
    expect(plan.confidence).toBeGreaterThanOrEqual(0)
    expect(plan.confidence).toBeLessThanOrEqual(0.98)
  })
})
