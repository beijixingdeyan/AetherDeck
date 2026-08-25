/**
 * 告警路由：列表（筛选/排序/分页/行级+字段级权限）、状态更新。
 * 数据级权限：行级作用域（self/team/all）由角色决定；
 * 字段级：非 admin 角色仅返回 shared/rbac.ts FIELD_VISIBILITY 白名单内的字段。
 */
import { createRoute, z } from '@hono/zod-openapi'
import { HTTPException } from 'hono/http-exception'
import {
  ALERT_SEVERITIES,
  ALERT_STATUSES,
  alertListQuery,
  alertUpdateSchema,
  ROLES_DEFINITIONS,
  visibleFields,
} from '@aether/shared'
import { getSession, enforcePermission } from '../auth.js'
import { paginate, queryAlerts, scopeAlerts } from '../db/store.js'

import type { Alert, AlertSeverity, Role } from '@aether/shared'
import type { App } from '../env.js'
import type { Store } from '../db/store.js'

const fullAlertSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  severity: z.enum(ALERT_SEVERITIES),
  status: z.enum(ALERT_STATUSES),
  source: z.string(),
  owner: z.string().optional(),
  tags: z.array(z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
})

/** 对外可见字段（字段级权限裁剪后的结构） */
const alertSchema = fullAlertSchema.partial().extend({
  id: z.string(),
  title: z.string(),
  severity: z.enum(ALERT_SEVERITIES),
  status: z.enum(ALERT_STATUSES),
  source: z.string(),
  createdAt: z.string(),
})

type AlertOut = z.infer<typeof alertSchema>

const paginatedAlertSchema = z.object({
  data: z.array(alertSchema),
  meta: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
  }),
})

/** 字段级可见性裁剪（admin 返回全部字段） */
function applyFieldMask(alert: Alert, role: Role): AlertOut {
  const whitelist = visibleFields(role, 'alerts')
  if (!whitelist) return alert
  const out: AlertOut = {
    id: alert.id,
    title: alert.title,
    severity: alert.severity as AlertSeverity,
    status: alert.status,
    source: alert.source,
    createdAt: alert.createdAt,
  }
  if (whitelist.includes('description')) out.description = alert.description
  if (whitelist.includes('owner')) out.owner = alert.owner
  if (whitelist.includes('tags')) out.tags = alert.tags
  if (whitelist.includes('updatedAt')) out.updatedAt = alert.updatedAt
  return out
}

export function registerAlertRoutes(app: App, store: Store): void {
  app.openapi(
    createRoute({
      method: 'get',
      path: '/api/alerts',
      tags: ['alerts'],
      summary: '告警列表（行级 + 字段级数据权限）',
      security: [{ bearerAuth: [] }],
      request: {
        query: alertListQuery,
      },
      responses: {
        200: {
          description: '告警分页列表',
          content: { 'application/json': { schema: paginatedAlertSchema } },
        },
        401: { description: '未认证' },
      },
    }),
    async (c) => {
      const q = c.req.valid('query')
      const s = getSession(c)
      const def = ROLES_DEFINITIONS.find((d) => d.id === s.role)
      const scoped = scopeAlerts(store.listAlerts(), def?.defaultScope ?? 'self', {
        id: s.sub,
        name: s.name,
        team: s.team,
      })
      const filtered = queryAlerts(scoped, {
        severity: q.severity,
        status: q.status,
        search: q.search,
        sortBy: q.sortBy,
        sortOrder: q.sortOrder,
      })
      const page = paginate(filtered, q.page, q.pageSize)
      return c.json({ ...page, data: page.data.map((a) => applyFieldMask(a, s.role)) }, 200)
    },
  )

  app.openapi(
    createRoute({
      method: 'patch',
      path: '/api/alerts/{id}',
      tags: ['alerts'],
      summary: '更新告警状态（确认/解决/静默）',
      security: [{ bearerAuth: [] }],
      request: {
        params: z.object({ id: z.string() }),
        body: { content: { 'application/json': { schema: alertUpdateSchema } }, required: true },
      },
      responses: {
        200: {
          description: '更新后的告警',
          content: { 'application/json': { schema: fullAlertSchema } },
        },
        404: { description: '告警不存在' },
        403: { description: '无权限' },
      },
    }),
    async (c) => {
      enforcePermission(c, 'alerts:update')
      const { id } = c.req.valid('param')
      const body = c.req.valid('json')
      const alert = store.findAlert(id)
      if (!alert) throw new HTTPException(404, { message: '告警不存在' })
      const updated: Alert = {
        ...alert,
        status: body.status,
        owner: body.status === 'acknowledged' ? getSession(c).name : alert.owner,
        updatedAt: new Date().toISOString(),
      }
      store.upsertAlert(updated)
      return c.json(updated, 200)
    },
  )
}
