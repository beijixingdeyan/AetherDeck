/**
 * 看板路由（Dashboard）。
 * 数据提供者模式（继承自 Refine）：路由只做编排，数据来自 Store 抽象。
 */
import { createRoute, z } from '@hono/zod-openapi'
import { getSession } from '../auth.js'

import type { App } from '../env.js'
import type { Store } from '../db/store.js'

const kpiSchema = z.object({
  id: z.string(),
  title: z.string(),
  value: z.number(),
  unit: z.string(),
  delta: z.number(),
  trend: z.enum(['up', 'down', 'flat']),
  spark: z.array(z.number()),
  color: z.string(),
})

const seriesSchema = z.record(z.string(), z.array(z.object({ ts: z.string(), value: z.number() })))

const systemSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.enum(['healthy', 'degraded', 'down']),
  latencyMs: z.number(),
  errorRate: z.number(),
  uptime: z.number(),
})

export function registerDashboardRoutes(app: App, store: Store): void {
  app.openapi(
    createRoute({
      method: 'get',
      path: '/api/dashboard',
      tags: ['dashboard'],
      summary: '看板聚合数据：KPI、时间序列、系统健康',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: '看板数据',
          content: {
            'application/json': {
              schema: z.object({
                kpis: z.array(kpiSchema),
                series: seriesSchema,
                systems: z.array(systemSchema),
                role: z.string(),
                generatedAt: z.string(),
              }),
            },
          },
        },
        401: { description: '未认证' },
      },
    }),
    async (c) => {
      const s = getSession(c)
      const kpis = store.kpis()
      const series: Record<string, Array<{ ts: string; value: number }>> = {}
      for (const key of ['throughput', 'errorRate', 'latency', 'activeUsers']) {
        series[key] = store.series(key).slice(-7 * 24) // 最近 7 天
      }
      return c.json(
        {
          kpis,
          series,
          systems: store.systems(),
          role: s.role,
          generatedAt: new Date().toISOString(),
        },
        200,
      )
    },
  )
}
