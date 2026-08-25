/**
 * 认证路由：登录 / 当前会话。
 * 设计：无状态令牌 + OpenAPI 文档自动生成（RESTful + OpenAPI 3.0）。
 */
import { createRoute, z } from '@hono/zod-openapi'
import { HTTPException } from 'hono/http-exception'
import { loginSchema } from '@aether/shared'
import { getSession, signSession } from '../auth.js'

import type { App } from '../env.js'
import type { Store } from '../db/store.js'
import type { ApiConfig } from '../config.js'

export function registerAuthRoutes(app: App, store: Store, cfg: ApiConfig): void {
  app.openapi(
    createRoute({
      method: 'post',
      path: '/api/auth/login',
      tags: ['auth'],
      summary: '账号密码登录（演示账号见 README）',
      request: {
        body: { content: { 'application/json': { schema: loginSchema } }, required: true },
      },
      responses: {
        200: {
          description: '登录成功，返回会话',
          content: {
            'application/json': {
              schema: z.object({
                token: z.string(),
                user: z.object({
                  id: z.string(),
                  name: z.string(),
                  role: z.string(),
                  team: z.string(),
                  avatar: z.string().optional(),
                }),
                expiresAt: z.string(),
                redirectTo: z.string(),
              }),
            },
          },
        },
        401: { description: '邮箱或密码错误' },
      },
    }),
    async (c) => {
      const body = c.req.valid('json')
      const user = store.findUserByEmail(body.email)
      if (!user || user.status === 'disabled' || store.passwordFor(body.email) !== body.password) {
        throw new HTTPException(401, { message: '邮箱或密码错误' })
      }
      const token = signSession(
        { sub: user.id, name: user.name, email: user.email, role: user.role, team: user.team },
        cfg.authSecret,
        cfg.tokenTtlSeconds,
      )
      const expiresAt = new Date(Date.now() + cfg.tokenTtlSeconds * 1000).toISOString()
      return c.json(
        {
          token,
          user: {
            id: user.id,
            name: user.name,
            role: user.role,
            team: user.team,
            avatar: user.avatar,
          },
          expiresAt,
          redirectTo: user.role === 'viewer' ? '/dashboard' : '/dashboard',
        },
        200,
      )
    },
  )

  app.openapi(
    createRoute({
      method: 'get',
      path: '/api/auth/me',
      tags: ['auth'],
      summary: '获取当前会话用户',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: '当前用户',
          content: {
            'application/json': {
              schema: z.object({
                id: z.string(),
                name: z.string(),
                role: z.string(),
                team: z.string(),
                email: z.string(),
                avatar: z.string().optional(),
              }),
            },
          },
        },
        401: { description: '未认证' },
      },
    }),
    async (c) => {
      const s = getSession(c)
      const user = store.findUserById(s.sub)
      if (!user) return c.json({ message: '用户不存在' }, 401)
      return c.json(
        {
          id: user.id,
          name: user.name,
          role: user.role,
          team: user.team,
          email: user.email,
          avatar: user.avatar,
        },
        200,
      )
    },
  )
}
