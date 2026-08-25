/**
 * RBAC — Role Based Access Control.
 *
 * 权限模型设计（继承自 vue-element-admin / eladmin 的 RBAC 基因）：
 *   - 角色 (Role) → 权限点 (Permission `resource:action`) → 资源 (Resource)
 *   - 数据级权限：行级作用域 (all / team / self) 与字段级可见性（白名单）
 *   - 前端根据角色生成动态路由与菜单；后端在 API 中间件中强制执行相同判定。
 */

/** 系统中的受保护资源。 */
export const RESOURCES = [
  'dashboard',
  'monitoring',
  'ai.query',
  'workflows',
  'alerts',
  'users',
  'settings',
] as const
export type Resource = (typeof RESOURCES)[number]

/** 操作集合。 */
export const ACTIONS = ['read', 'create', 'update', 'delete', 'execute', 'approve'] as const
export type Action = (typeof ACTIONS)[number]

/** 权限点字符串，形如 `alerts:update`。 */
export type Permission = `${Resource}:${Action}`

/** 内置角色。 */
export const ROLES = ['admin', 'operator', 'analyst', 'viewer'] as const
export type Role = (typeof ROLES)[number]

/** 行级数据作用域。 */
export const SCOPES = ['all', 'team', 'self'] as const
export type Scope = (typeof SCOPES)[number]

export interface RoleDefinition {
  id: Role
  label: string
  description: string
  permissions: Permission[]
  /** 行级数据作用域（未命中专项配置时的兜底）。 */
  defaultScope: Scope
  /** 可授予该角色的权限上限（admin 为 all）。 */
  grantsTo: Role[]
}

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  admin: RESOURCES.flatMap((r) => ACTIONS.map((a) => `${r}:${a}` as Permission)),
  operator: [
    'dashboard:read',
    'monitoring:read',
    'monitoring:update',
    'alerts:read',
    'alerts:update',
    'alerts:execute',
    'ai.query:read',
    'ai.query:execute',
    'workflows:read',
    'workflows:execute',
    'settings:read',
    'settings:update',
  ],
  analyst: [
    'dashboard:read',
    'monitoring:read',
    'alerts:read',
    'ai.query:read',
    'ai.query:execute',
    'workflows:read',
    'workflows:create',
    'workflows:update',
  ],
  viewer: ['dashboard:read', 'monitoring:read', 'alerts:read', 'ai.query:read', 'workflows:read'],
}

export const ROLES_DEFINITIONS: RoleDefinition[] = [
  {
    id: 'admin',
    label: '系统管理员',
    description: '全部资源与操作，含用户与权限管理。',
    permissions: ROLE_PERMISSIONS.admin,
    defaultScope: 'all',
    grantsTo: ['admin'],
  },
  {
    id: 'operator',
    label: '运维值班',
    description: '看板、告警处置、AI 查询与工作流执行。',
    permissions: ROLE_PERMISSIONS.operator,
    defaultScope: 'team',
    grantsTo: ['operator', 'analyst', 'viewer'],
  },
  {
    id: 'analyst',
    label: '数据分析师',
    description: '只读看板、AI 查询与报表、编排工作流。',
    permissions: ROLE_PERMISSIONS.analyst,
    defaultScope: 'self',
    grantsTo: ['analyst', 'viewer'],
  },
  {
    id: 'viewer',
    label: '只读访客',
    description: '只读访问看板、监控与告警。',
    permissions: ROLE_PERMISSIONS.viewer,
    defaultScope: 'self',
    grantsTo: ['viewer'],
  },
]

/** 字段级可见性白名单：admin 可见全部字段，其余角色对部分敏感字段不可见。 */
export const FIELD_VISIBILITY: Record<Resource, Partial<Record<Role, string[]>>> = {
  users: {
    viewer: ['id', 'name', 'avatar', 'role'],
    analyst: ['id', 'name', 'avatar', 'role', 'team', 'status'],
    operator: ['id', 'name', 'avatar', 'role', 'team', 'status', 'email'],
  },
  alerts: {
    viewer: ['id', 'severity', 'title', 'source', 'status', 'createdAt'],
    analyst: ['id', 'severity', 'title', 'source', 'status', 'owner', 'createdAt'],
  },
  dashboard: {},
  monitoring: {},
  'ai.query': {},
  workflows: {},
  settings: {},
}

/** 判定：某角色是否拥有某权限点。 */
export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission)
}

/** 判定：角色行级作用域是否覆盖目标作用域。 */
export function hasScope(role: Role, required: Scope): boolean {
  const def = ROLES_DEFINITIONS.find((d) => d.id === role)
  const hierarchy: Record<Scope, number> = { self: 0, team: 1, all: 2 }
  return def ? hierarchy[def.defaultScope] >= hierarchy[required] : false
}

/** 返回角色在某个资源上可见的字段白名单（undefined 表示全部字段可见）。 */
export function visibleFields(role: Role, resource: Resource): string[] | undefined {
  return FIELD_VISIBILITY[resource]?.[role]
}

/** 根据角色生成可访问的路由标识（动态权限路由，前端据此过滤菜单）。 */
export function routesForRole(role: Role): Resource[] {
  return RESOURCES.filter((r) => ROLE_PERMISSIONS[role].some((p) => p.startsWith(`${r}:`)))
}

/** 求出两个角色中权限更小者的交集（用于“授予”校验）。 */
export function intersectPermissions(a: Role, b: Role): Permission[] {
  const pa = new Set(ROLE_PERMISSIONS[a])
  return ROLE_PERMISSIONS[b].filter((p) => pa.has(p))
}
