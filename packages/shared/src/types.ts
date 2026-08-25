/**
 * 领域模型 — AetherDeck 数据运营指挥中心。
 * 所有类型在与数据库无关的内存数据层之上定义，
 * 前后端通过本包共享，保证契约一致（Appsmith/Refine 式“数据提供者契约”）。
 */

import type { Role, Resource } from './rbac'

/** 用户 */
export interface User {
  id: string
  name: string
  email: string
  avatar?: string
  role: Role
  team: string
  status: 'active' | 'disabled'
  lastActiveAt: string
  createdAt: string
}

/** 健康的会话（不含密码等敏感信息） */
export interface AuthSession {
  token: string
  user: PublicUser
  issuedAt: string
  expiresAt: string
}

/** 对外暴露的用户信息（隐藏 email 之外的敏感字段由字段级权限控制） */
export interface PublicUser {
  id: string
  name: string
  role: Role
  team: string
  avatar?: string
}

/** KPI 指标定义 */
export interface KpiDefinition {
  id: string
  title: string
  value: number
  unit: string
  /** 环比/同比 变化率（0~1） */
  delta: number
  trend: 'up' | 'down' | 'flat'
  spark: number[]
  color: string
}

/** 时间序列数据点 */
export interface SeriesPoint {
  ts: string
  value: number
}

/** 系统/服务健康状态 */
export interface SystemHealth {
  id: string
  name: string
  status: 'healthy' | 'degraded' | 'down'
  latencyMs: number
  errorRate: number
  uptime: number
}

/** 告警 */
export const ALERT_SEVERITIES = ['critical', 'high', 'medium', 'low'] as const
export type AlertSeverity = (typeof ALERT_SEVERITIES)[number]

export const ALERT_STATUSES = ['open', 'acknowledged', 'resolved', 'suppressed'] as const
export type AlertStatus = (typeof ALERT_STATUSES)[number]

export interface Alert {
  id: string
  title: string
  description: string
  severity: AlertSeverity
  status: AlertStatus
  source: string
  owner?: string
  tags: string[]
  createdAt: string
  updatedAt: string
}

/** AI 查询（自然语言 → 结构化结果） */
export type QueryStatus = 'idle' | 'thinking' | 'querying' | 'done' | 'error'

export interface AiQueryRequest {
  prompt: string
  /** 目标数据集（可选） */
  dataset?: string
  /** 附加物化条件 */
  filters?: Record<string, string>
}

export interface AiQueryResult {
  id: string
  prompt: string
  /** 生成的（伪）SQL */
  sql: string
  /** 生成的自然语言解释 */
  explanation: string
  /** 建议的图表类型 */
  chartType: 'line' | 'bar' | 'area' | 'pie' | 'table'
  columns: string[]
  rows: Array<Record<string, string | number | boolean | null>>
  /** 置信度 0~1 */
  confidence: number
  /** 是否触发了异常检测 */
  anomalyHit: boolean
  anomalies?: Array<{ label: string; value: number; threshold: number }>
  executedAt: string
}

/** 工作流（可视化流程设计器） */
export const WORKFLOW_STATUSES = ['draft', 'active', 'paused', 'archived'] as const
export type WorkflowStatus = (typeof WORKFLOW_STATUSES)[number]

export const WORKFLOW_NODE_KINDS = [
  'trigger',
  'condition',
  'action',
  'notification',
  'delay',
] as const
export type NodeKind = (typeof WORKFLOW_NODE_KINDS)[number]

export const WORKFLOW_EDGE_KINDS = ['default', 'conditionTrue', 'conditionFalse'] as const
export type EdgeKind = (typeof WORKFLOW_EDGE_KINDS)[number]

export interface WorkflowNode {
  id: string
  kind: NodeKind
  label: string
  position: { x: number; y: number }
  config: Record<string, string>
}

export interface WorkflowEdge {
  id: string
  source: string
  target: string
  kind: EdgeKind
  label?: string
}

export interface Workflow {
  id: string
  name: string
  description: string
  status: WorkflowStatus
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  owner: string
  updatedAt: string
  runs: WorkflowRun[]
}

export interface WorkflowRun {
  id: string
  workflowId: string
  status: 'running' | 'success' | 'failed' | 'cancelled'
  startedAt: string
  finishedAt?: string
  currentNode?: string
  /** 执行痕迹：节点 id -> 状态 */
  trace: Record<string, 'pending' | 'running' | 'ok' | 'failed'>
}

/** 通知/事件（SSE 实时推送） */
export interface RealtimeEvent<T = unknown> {
  id: string
  type: 'alert' | 'run' | 'presence' | 'system'
  payload: T
  occurredAt: string
}

/** 审计日志条目 */
export interface AuditEntry {
  id: string
  actor: string
  action: string
  resource: Resource
  detail: string
  createdAt: string
}

/** 主题偏好（可持久化） */
export interface ThemePreference {
  mode: 'light' | 'dark' | 'system'
  /** 主色（OKLCh hue） */
  hue: number
  accentHue: number
  density: 'comfortable' | 'compact'
  reducedMotion: boolean
  glassIntensity: 'subtle' | 'medium' | 'strong'
}

/** 登录请求/响应 */
export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  session: AuthSession
  redirectTo: string
}

/** 分页元数据 */
export interface PageMeta {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface Paginated<T> {
  data: T[]
  meta: PageMeta
}
