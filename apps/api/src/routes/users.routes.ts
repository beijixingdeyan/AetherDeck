/**
 * 用户与权限管理路由（仅 admin 角色）。
 * 设计：字段级数据权限 —— 非 admin 角色在共享的 USER_FIELDS 白名单下可见部分字段
 * （继承 vue-element-admin 的 RBAC + 字段级脱敏理念）。
 */
import { createRoute, z } from '@hono/zod-openapi'
import { HTTPException } from 'hono/http-exception'
import { ROLES, userUpsertSchema, visibleFields } from '@aether/shared'
import { getSession, enforcePermission } from '../auth.js'
import { newId } from '../env.js'
import { paginate } from '../db/store.js'

import type { Role, User } from '@aether/shared'
import type { App } from '../env.js'
import type { Store } from '../db/store.js'

const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().optional(), // 字段级权限下对非 admin 裁剪
  avatar: z.string().optional(),
  role: z.enum(ROLES),
  team: z.string(),
  status: z.enum(['active', 'disabled']),
  lastActiveAt: z.string().optional(),
  createdAt: z.string().optional(),
})

type UserOut = z.infer<typeof userSchema>

const userListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  role: z.enum(ROLES).optional(),
  search: z.string().trim().max(80).optional(),
})

/** 字段级可见性裁剪（非 admin 只返回其白名单字段） */
function applyFieldMask(user: User, role: Role): UserOut {
  const whitelist = visibleFields(role, 'users')
  if (!whitelist) return user
  const out: UserOut = {
    id: user.id,
    name: user.name,
    role: user.role,
    team: user.team,
    status: user.status,
  }
  if (whitelist.includes('email')) out.email = user.email
  if (whitelist.includes('avatar') && user.avatar) out.avatar = user.avatar
  if (whitelist.includes('lastActiveAt')) out.lastActiveAt = user.lastActiveAt
  if (whitelist.includes('createdAt')) out.createdAt = user.createdAt
  return out
}

export function registerUserRoutes(app: App, store: Store): void {
  app.openapi(
    createRoute({
      method: 'get',
      path: '/api/users',
      tags: ['users'],
      summary: '用户列表（仅 admin）',
      security: [{ bearerAuth: [] }],
      request: { query: userListSchema },
      responses: {
        200: {
          description: '用户分页列表',
          content: {
            'application/json': {
              schema: z.object({
                data: z.array(userSchema),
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
        403: { description: '仅 admin 可访问' },
      },
    }),
    async (c) => {
      enforcePermission(c, 'users:read')
      const q = c.req.valid('query')
      const caller = getSession(c)
      let users = store.listUsers()
      if (q.role) users = users.filter((u) => u.role === q.role)
      if (q.search) {
        const s = q.search.toLowerCase()
        users = users.filter(
          (u) => u.name.toLowerCase().includes(s) || u.email.toLowerCase().includes(s),
        )
      }
      const page = paginate(users, q.page, q.pageSize)
      return c.json({ ...page, data: page.data.map((u) => applyFieldMask(u, caller.role)) }, 200)
    },
  )

  app.openapi(
    createRoute({
      method: 'post',
      path: '/api/users',
      tags: ['users'],
      summary: '创建用户（仅 admin）',
      security: [{ bearerAuth: [] }],
      request: {
        body: { content: { 'application/json': { schema: userUpsertSchema } }, required: true },
      },
      responses: {
        201: { description: '创建成功', content: { 'application/json': { schema: userSchema } } },
        409: { description: '邮箱已存在' },
      },
    }),
    async (c) => {
      enforcePermission(c, 'users:create')
      const body = c.req.valid('json')
      if (store.findUserByEmail(body.email)) {
        throw new HTTPException(409, { message: '邮箱已存在' })
      }
      const now = new Date().toISOString()
      const user: User = {
        id: newId('usr'),
        name: body.name,
        email: body.email,
        role: body.role,
        team: body.team,
        status: 'active',
        lastActiveAt: now,
        createdAt: now,
      }
      store.upsertUser(user)
      return c.json(user, 201)
    },
  )

  app.openapi(
    createRoute({
      method: 'patch',
      path: '/api/users/{id}',
      tags: ['users'],
      summary: '更新用户信息/状态（仅 admin）',
      security: [{ bearerAuth: [] }],
      request: {
        params: z.object({ id: z.string() }),
        body: {
          content: {
            'application/json': {
              schema: z.object({
                name: z.string().min(1).max(40).optional(),
                role: z.enum(ROLES).optional(),
                team: z.string().max(40).optional(),
                status: z.enum(['active', 'disabled']).optional(),
              }),
            },
          },
          required: true,
        },
      },
      responses: {
        200: { description: '更新成功', content: { 'application/json': { schema: userSchema } } },
        404: { description: '用户不存在' },
      },
    }),
    async (c) => {
      enforcePermission(c, 'users:update')
      const { id } = c.req.valid('param')
      const body = c.req.valid('json')
      const user = store.findUserById(id)
      if (!user) throw new HTTPException(404, { message: '用户不存在' })
      store.upsertUser({ ...user, ...body })
      return c.json(store.findUserById(id)!, 200)
    },
  )
}
