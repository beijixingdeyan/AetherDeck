/**
 * AetherDeck API 应用组装。
 * - RESTful + OpenAPI 3.0 文档自动生成（@hono/zod-openapi）
 * - RBAC 权限点守卫（shared/rbac.ts 同一套判定逻辑）
 * - SSE 实时事件中枢（PubSub）
 */
import { OpenAPIHono } from '@hono/zod-openapi'
import { swaggerUI } from '@hono/swagger-ui'
import { HTTPException } from 'hono/http-exception'

import { requireAuth } from './auth.js'
import { createEngine } from './ai.js'
import { Store } from './db/store.js'
import { PubSub } from './lib/pubsub.js'
import { registerAuthRoutes } from './routes/auth.routes.js'
import { registerAlertRoutes } from './routes/alerts.routes.js'
import { registerDashboardRoutes } from './routes/dashboard.routes.js'
import { registerAiRoutes, createQueryHistory } from './routes/ai.routes.js'
import { registerWorkflowRoutes } from './routes/workflows.routes.js'
import { registerUserRoutes } from './routes/users.routes.js'
import { registerSettingsRoutes } from './routes/settings.routes.js'
import { registerStreamRoutes } from './routes/stream.routes.js'

import type { ThemePreference } from '@aether/shared'
import type { ApiConfig } from './config.js'
import type { App, AppEnv } from './env.js'

export interface AetherApi {
  app: App
  store: Store
  pubsub: PubSub
  engine: ReturnType<typeof createEngine>
}

/** 逐应用实例化（便于测试注入独立 Store） */
export function createApp(cfg: ApiConfig, storeOverride?: Store): AetherApi {
  const store = storeOverride ?? new Store()
  const engine = createEngine(store)
  const pubsub = new PubSub()
  const queryHistory = createQueryHistory()
  const preferences = new Map<string, ThemePreference>()

  const app = new OpenAPIHono<AppEnv>()

  /* ---- 鉴权（登录与健康检查豁免；SSE 用 ?token= 鉴权也一并放行） ---- */
  app.use('/api/*', async (c, next) => {
    const path = c.req.path
    if (path === '/api/auth/login' || path === '/api/health' || path === '/api/stream') {
      return next()
    }
    return requireAuth(cfg.authSecret)(c, next)
  })

  /* ---- 业务路由 ---- */
  registerAuthRoutes(app, store, cfg)
  registerDashboardRoutes(app, store)
  registerAlertRoutes(app, store)
  registerAiRoutes(app, store, engine, queryHistory)
  registerWorkflowRoutes(app, store)
  registerUserRoutes(app, store)
  registerSettingsRoutes(app, preferences)
  registerStreamRoutes(app, store, pubsub, cfg)

  /* ---- OpenAPI 文档 + Swagger UI ---- */
  app.openAPIRegistry.registerComponent('securitySchemes', 'bearerAuth', {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
  })
  app.doc('/openapi.json', {
    openapi: '3.0.0',
    info: {
      title: 'AetherDeck API',
      version: '0.1.0',
      description:
        'AI 原生数据运营指挥中心 —— RESTful + RBAC + SSE 实时流。文档由 Zod schemas 自动生成。',
    },
    servers: [{ url: '/' }],
  })
  app.get('/docs', swaggerUI({ url: '/openapi.json' }))

  /* ---- 运维端点 ---- */
  app.get('/api/health', (c) =>
    c.json({ status: 'ok', uptime: process.uptime(), ts: new Date().toISOString() }, 200),
  )

  app.get('/', (c) =>
    c.json({
      name: 'AetherDeck API',
      version: '0.1.0',
      docs: '/docs',
      openapi: '/openapi.json',
      health: '/api/health',
    }),
  )

  /* ---- 统一 404 / 错误处理 ---- */
  app.notFound((c) =>
    c.json({ error: 'not_found', message: `未找到 ${c.req.method} ${c.req.path}` }, 404),
  )
  app.onError((err, c) => {
    // 业务异常（403/404/409/401）按原状态返回，其余视为内部错误
    if (err instanceof HTTPException) {
      return err.getResponse()
    }
    console.error(`[aether-api] ${err.message}`)
    return c.json({ error: 'internal', message: '服务内部错误' }, 500)
  })

  return { app, store, pubsub, engine }
}
