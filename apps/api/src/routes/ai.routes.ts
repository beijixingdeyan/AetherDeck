/**
 * AI 原生分析路由：自然语言 → SQL/报表（AetherDeck 核心创新维度）。
 * 请求解析 → 引擎推理（本地规则或外部 LLM）→ 物化聚合 → 记录查询历史。
 */
import { createRoute, z } from '@hono/zod-openapi'
import { aiQuerySchema, queryListQuery } from '@aether/shared'
import { getSession, enforcePermission } from '../auth.js'
import { newId } from '../env.js'

import type { AiQueryResult } from '@aether/shared'
import type { App } from '../env.js'
import type { Store } from '../db/store.js'
import type { AiEngine } from '../ai.js'

export interface QueryHistoryEntry extends AiQueryResult {
  email: string
}

const resultSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  sql: z.string(),
  explanation: z.string(),
  chartType: z.enum(['line', 'bar', 'area', 'pie', 'table']),
  columns: z.array(z.string()),
  rows: z.array(z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]))),
  confidence: z.number(),
  anomalyHit: z.boolean(),
  anomalies: z
    .array(z.object({ label: z.string(), value: z.number(), threshold: z.number() }))
    .optional(),
  executedAt: z.string(),
})

export function createQueryHistory(): QueryHistoryEntry[] {
  return []
}

export function registerAiRoutes(
  app: App,
  store: Store,
  engine: AiEngine,
  history: QueryHistoryEntry[],
): void {
  app.openapi(
    createRoute({
      method: 'post',
      path: '/api/ai/query',
      tags: ['ai'],
      summary: '自然语言数据查询：返回解析后的 SQL、聚合结果与异常检测',
      security: [{ bearerAuth: [] }],
      request: {
        body: { content: { 'application/json': { schema: aiQuerySchema } }, required: true },
      },
      responses: {
        200: { description: '查询结果', content: { 'application/json': { schema: resultSchema } } },
        403: { description: '无权限' },
      },
    }),
    async (c) => {
      enforcePermission(c, 'ai.query:execute')
      const body = c.req.valid('json')
      const session = getSession(c)
      const analyzed = await engine.analyze(body.prompt, body.dataset)
      const result: AiQueryResult = {
        ...analyzed,
        id: newId('qry'),
        prompt: body.prompt,
        executedAt: new Date().toISOString(),
      }
      history.unshift({ ...result, email: session.email })
      if (history.length > 50) history.length = 50
      return c.json(result, 200)
    },
  )

  app.openapi(
    createRoute({
      method: 'get',
      path: '/api/ai/history',
      tags: ['ai'],
      summary: '我的查询历史',
      security: [{ bearerAuth: [] }],
      request: { query: queryListQuery },
      responses: {
        200: {
          description: '查询历史分页',
          content: {
            'application/json': {
              schema: z.object({
                data: z.array(resultSchema),
                meta: z.object({
                  page: z.number(),
                  pageSize: z.number(),
                  total: z.number(),
                  totalPages: z.number(),
                }),
              }),
            },
          },
        },
      },
    }),
    async (c) => {
      enforcePermission(c, 'ai.query:read')
      const q = c.req.valid('query')
      const session = getSession(c)
      const mine = history.filter((h) => h.email === session.email)
      const total = mine.length
      const start = (q.page - 1) * q.pageSize
      return c.json(
        {
          data: mine.slice(start, start + q.pageSize),
          meta: {
            page: q.page,
            pageSize: q.pageSize,
            total,
            totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
          },
        },
        200,
      )
    },
  )

  void store
}
