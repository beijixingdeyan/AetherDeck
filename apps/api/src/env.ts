import type { OpenAPIHono } from '@hono/zod-openapi'

import type { SessionPayload } from './auth.js'

/** Hono 应用的环境类型（注入会话变量） */
export interface AppEnv {
  Variables: {
    session: SessionPayload
  }
}

export type App = OpenAPIHono<AppEnv>

/** 简单的 ULID 风格 id 生成（无外部依赖） */
export function newId(prefix: string): string {
  const time = Date.now().toString(36)
  const rand = Math.random().toString(36).slice(2, 8)
  return `${prefix}_${time}${rand}`
}
