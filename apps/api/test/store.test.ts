import { describe, expect, it } from 'vitest'
import { createEngine } from '../src/ai.js'
import { queryAlerts, paginate } from '../src/db/store.js'
import { Store } from '../src/db/store.js'

describe('数据仓库：分页与告警查询辅助', () => {
  it('paginate 边界：空列表 / 跨页', () => {
    expect(paginate([], 1, 10).meta.total).toBe(0)
    const items = Array.from({ length: 25 }, (_, i) => i)
    const p2 = paginate(items, 2, 10)
    expect(p2.data).toHaveLength(10)
    expect(p2.meta.totalPages).toBe(3)
    expect(paginate(items, 99, 10).meta.page).toBe(3)
  })

  it('queryAlerts 支持筛选与排序', () => {
    const store = new Store()
    const alerts = store.listAlerts()
    const critical = queryAlerts(alerts, { severity: 'critical', status: 'open' })
    expect(critical.every((a) => a.severity === 'critical' && a.status === 'open')).toBe(true)

    const sorted = queryAlerts(alerts, { sortBy: 'severity', sortOrder: 'desc' })
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1]!
      const cur = sorted[i]!
      expect(sevIdx(prev) >= sevIdx(cur)).toBe(true)
    }
  })

  it('AI 引擎对真实仓库执行聚合', async () => {
    const store = new Store()
    const engine = createEngine(store)
    const result = await engine.analyze('过去 7 天流量按日的趋势')
    expect(result.rows.length).toBeGreaterThan(0)
    expect(result.columns).toContain('bucket')
    expect(result.sql).toContain('SELECT')
    expect(result.confidence).toBeGreaterThan(0)
  })
})

function sevIdx(a: { severity: string }): number {
  return { critical: 4, high: 3, medium: 2, low: 1 }[a.severity] ?? 0
}
