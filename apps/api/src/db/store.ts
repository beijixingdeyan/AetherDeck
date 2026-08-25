/**
 * 内存数据仓库 —— 演示数据的唯一事实源。
 * 生产环境替换为 PostgreSQL 等持久化存储时，只需实现相同的查询接口
 * （Refine 式「数据提供者」抽象：路由层与数据层解耦）。
 */
import type {
  Alert,
  AlertSeverity,
  AlertStatus,
  KpiDefinition,
  Paginated,
  SeriesPoint,
  SystemHealth,
  User,
  Workflow,
} from '@aether/shared'
import { createSeed } from './seed.js'
import type { SeedData } from './seed.js'

export class Store {
  private data: SeedData

  constructor() {
    this.data = createSeed()
  }

  get seed(): SeedData {
    return this.data
  }

  /* ---------- 用户 ---------- */

  listUsers(): User[] {
    return this.data.users
  }

  findUserByEmail(email: string): User | undefined {
    return this.data.users.find((u) => u.email.toLowerCase() === email.toLowerCase())
  }

  findUserById(id: string): User | undefined {
    return this.data.users.find((u) => u.id === id)
  }

  upsertUser(u: User): void {
    const idx = this.data.users.findIndex((x) => x.id === u.id)
    if (idx >= 0) this.data.users[idx] = u
    else this.data.users.push(u)
  }

  passwordFor(email: string): string | undefined {
    return this.data.demoPasswords[email.toLowerCase()]
  }

  /* ---------- 看板 ---------- */

  kpis(): KpiDefinition[] {
    return this.data.kpis
  }

  series(key: string): SeriesPoint[] {
    return this.data.series[key] ?? []
  }

  systems(): SystemHealth[] {
    return this.data.systems
  }

  /* ---------- 告警 ---------- */

  listAlerts(): Alert[] {
    return this.data.alerts
  }

  findAlert(id: string): Alert | undefined {
    return this.data.alerts.find((a) => a.id === id)
  }

  upsertAlert(a: Alert): void {
    const idx = this.data.alerts.findIndex((x) => x.id === a.id)
    if (idx >= 0) this.data.alerts[idx] = a
    else this.data.alerts.push(a)
  }

  pushAlert(a: Alert): void {
    this.data.alerts.unshift(a)
  }

  /* ---------- 工作流 ---------- */

  listWorkflows(): Workflow[] {
    return this.data.workflows
  }

  findWorkflow(id: string): Workflow | undefined {
    return this.data.workflows.find((w) => w.id === id)
  }

  upsertWorkflow(w: Workflow): void {
    const idx = this.data.workflows.findIndex((x) => x.id === w.id)
    if (idx >= 0) this.data.workflows[idx] = w
    else this.data.workflows.push(w)
  }
}

/* ---------- 查询辅助 ---------- */

/** 通用分页（返回数据 + 分页元信息） */
export function paginate<T>(items: T[], page: number, pageSize: number): Paginated<T> {
  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * pageSize
  return {
    data: items.slice(start, start + pageSize),
    meta: { page: safePage, pageSize, total, totalPages },
  }
}

export interface AlertFilters {
  severity?: AlertSeverity
  status?: AlertStatus
  search?: string
  sortBy?: 'createdAt' | 'severity' | 'title'
  sortOrder?: 'asc' | 'desc'
}

const SEVERITY_WEIGHT: Record<AlertSeverity, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
}

/** 告警列表查询：筛选 + 排序（行级权限过滤由调用方先行注入） */
export function queryAlerts(alerts: Alert[], f: AlertFilters): Alert[] {
  let out = alerts
  if (f.severity) out = out.filter((a) => a.severity === f.severity)
  if (f.status) out = out.filter((a) => a.status === f.status)
  if (f.search) {
    const q = f.search.toLowerCase()
    out = out.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.source.toLowerCase().includes(q) ||
        a.tags.some((t) => t.includes(q)),
    )
  }
  const order = f.sortOrder === 'asc' ? 1 : -1
  const key = f.sortBy ?? 'createdAt'
  return [...out].sort((a, b) => {
    if (key === 'severity')
      return (SEVERITY_WEIGHT[a.severity] - SEVERITY_WEIGHT[b.severity]) * order
    if (key === 'title') return a.title.localeCompare(b.title) * order
    return (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0) * order
  })
}

/** 按角色作用域过滤告警（行级数据权限） */
export function scopeAlerts(
  alerts: Alert[],
  scope: 'all' | 'team' | 'self',
  user: Pick<User, 'id' | 'name' | 'team'>,
): Alert[] {
  if (scope === 'all') return alerts
  return alerts.filter((a) => {
    if (scope === 'self') return !a.owner || a.owner === user.name
    // team：值班组内成员负责的告警
    return (
      !a.owner ||
      a.owner === user.name ||
      (['苏晚晴', '陈慕远', '林致远'].includes(a.owner) && user.team === 'SRE 值班')
    )
  })
}
