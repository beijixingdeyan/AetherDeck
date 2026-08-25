/**
 * Zod schemas — 前后端共享的输入校验契约（RESTful + OpenAPI 由本模块自动生成）。
 * 服务端在路由层校验，前端在 React Hook Form 中复用同一 schema。
 */
import { z } from 'zod'
import { ROLES } from './rbac'
import {
  ALERT_SEVERITIES,
  ALERT_STATUSES,
  WORKFLOW_EDGE_KINDS,
  WORKFLOW_NODE_KINDS,
  WORKFLOW_STATUSES,
} from './types'

/** 登录 */
export const loginSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址').default(''),
  password: z.string().min(6, '密码至少 6 位').default(''),
})
export type LoginInput = z.infer<typeof loginSchema>

/** 创建/更新用户 */
export const userUpsertSchema = z.object({
  name: z.string().min(1, '姓名不能为空').max(40),
  email: z.string().email('请输入有效的邮箱地址'),
  role: z.enum(ROLES),
  team: z.string().min(1).max(40),
  password: z.string().min(6).optional(),
})
export type UserUpsertInput = z.infer<typeof userUpsertSchema>

/** AI 查询请求 */
export const aiQuerySchema = z.object({
  prompt: z.string().trim().min(3, '请输入至少 3 个字符的查询意图').max(600),
  dataset: z.string().optional(),
  filters: z.record(z.string(), z.string()).optional(),
})
export type AiQueryInput = z.infer<typeof aiQuerySchema>

/** 查询历史分页参数 */
export const queryListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
})

/** 告警筛选参数 */
export const alertListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  severity: z.enum(ALERT_SEVERITIES).optional(),
  status: z.enum(ALERT_STATUSES).optional(),
  search: z.string().trim().max(80).optional(),
  sortBy: z.enum(['createdAt', 'severity', 'title']).optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})
export type AlertListInput = z.infer<typeof alertListQuery>

/** 告警状态更新 */
export const alertUpdateSchema = z.object({
  status: z.enum(ALERT_STATUSES),
  owner: z.string().max(40).optional(),
})
export type AlertUpdateInput = z.infer<typeof alertUpdateSchema>

/** 用户列表查询 */
export const userListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  role: z.enum(ROLES).optional(),
  search: z.string().trim().max(80).optional(),
})

/** 工作流节点配置校验 */
const nodeKindSchema = z.enum(WORKFLOW_NODE_KINDS)
export const workflowNodeSchema = z.object({
  id: z.string().min(1),
  kind: nodeKindSchema,
  label: z.string().min(1).max(60),
  position: z.object({ x: z.number(), y: z.number() }),
  config: z.record(z.string(), z.string()),
})

export const workflowEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  kind: z.enum(WORKFLOW_EDGE_KINDS),
  label: z.string().max(40).optional(),
})

export const workflowUpsertSchema = z.object({
  name: z.string().min(1, '工作流名称不能为空').max(60),
  description: z.string().max(200).optional().default(''),
  status: z.enum(WORKFLOW_STATUSES).default('draft'),
  nodes: z.array(workflowNodeSchema).min(1, '至少需要一个节点'),
  edges: z.array(workflowEdgeSchema).max(200),
})
export type WorkflowUpsertInput = z.infer<typeof workflowUpsertSchema>

/** 主题偏好持久化 */
export const themePreferenceSchema = z.object({
  mode: z.enum(['light', 'dark', 'system']),
  hue: z.number().int().min(0).max(360),
  accentHue: z.number().int().min(0).max(360),
  density: z.enum(['comfortable', 'compact']),
  reducedMotion: z.boolean(),
  glassIntensity: z.enum(['subtle', 'medium', 'strong']),
})
export type ThemePreferenceInput = z.infer<typeof themePreferenceSchema>

/** 通用分页响应结构 */
export const paginatedSchema = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    data: z.array(item),
    meta: z.object({
      page: z.number(),
      pageSize: z.number(),
      total: z.number(),
      totalPages: z.number(),
    }),
  })

export { z }
