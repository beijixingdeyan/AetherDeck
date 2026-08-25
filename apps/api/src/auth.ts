/**
 * 认证与会话 —— 无状态 HMAC 令牌（演示环境）。
 * 生产环境请替换为 OIDC / JWT 公钥校验；令牌结构不包含任何密码。
 */
import { createHmac, timingSafeEqual } from 'node:crypto'
import { HTTPException } from 'hono/http-exception'
import type { Context, MiddlewareHandler } from 'hono'
import { can, hasScope } from '@aether/shared'

import type { Permission, Role, Scope } from '@aether/shared'

export interface SessionPayload {
  sub: string
  name: string
  email: string
  role: Role
  team: string
  exp: number
}

export interface AuthContext {
  session: SessionPayload
}

export function signSession(
  payload: Omit<SessionPayload, 'exp'>,
  secret: string,
  ttlSeconds: number,
): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url')
  const sig = createHmac('sha256', secret).update(body).digest('hex')
  return `${body}.${sig}`
}

export function verifySession(token: string, secret: string): SessionPayload | null {
  const dot = token.lastIndexOf('.')
  if (dot <= 0) return null
  const body = token.slice(0, dot)
  const sig = token.slice(dot + 1)
  const expected = createHmac('sha256', secret).update(body).digest('hex')
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload
    if (typeof payload.exp !== 'number' || payload.exp * 1000 < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

/** 从 Authorization: Bearer 提取并校验会话 */
export function sessionFromHeader(c: Context, secret: string): SessionPayload | null {
  const header = c.req.header('authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return null
  return verifySession(token, secret)
}

/**
 * 认证中间件（OpenAPI security bearerAuth）。
 * 401：未认证；403：角色不具备权限点。
 */
export function requireAuth(secret: string): MiddlewareHandler {
  return async (c, next) => {
    const session = sessionFromHeader(c, secret)
    if (!session) {
      return c.json({ error: 'unauthorized', message: '登录已过期，请重新登录' }, 401)
    }
    c.set('session', session)
    await next()
  }
}

/** 权限点守卫：must 拥有 resource:action */
export function requirePermission(permission: Permission): MiddlewareHandler {
  return async (c, next) => {
    const session = c.get('session') as SessionPayload
    if (!can(session.role, permission)) {
      return c.json({ error: 'forbidden', message: `缺少权限 ${permission}` }, 403)
    }
    await next()
  }
}

/** 数据级作用域守卫 */
export function requireScope(scope: Scope): MiddlewareHandler {
  return async (c, next) => {
    const session = c.get('session') as SessionPayload
    if (!hasScope(session.role, scope)) {
      return c.json({ error: 'forbidden', message: `角色 ${session.role} 无权访问该级别数据` }, 403)
    }
    await next()
  }
}

/** handler 内权限断言（抛 HTTPException(403) 而非返回 Response，
 *  保证 openapi handler 的返回类型是单一 TypedResponse） */
export function enforcePermission(c: Context, permission: Permission): void {
  const session = c.get('session') as SessionPayload
  if (!can(session.role, permission)) {
    throw new HTTPException(403, { message: `缺少权限 ${permission}` })
  }
}

export function getSession(c: Context): SessionPayload {
  return c.get('session') as SessionPayload
}
