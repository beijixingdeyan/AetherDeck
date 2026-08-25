/**
 * 实时事件流（SSE）：告警推送 / 工作流运行 / 在线协作 presence。
 * 前端通过 EventSource(/api/stream?token=…) 订阅；服务端断线自动清理订阅。
 */
import { streamSSE } from 'hono/streaming'
import { createRandom } from '../lib/random.js'
import { verifySession } from '../auth.js'

import { newId } from '../env.js'
import type { App } from '../env.js'
import type { ApiConfig } from '../config.js'
import type { Store } from '../db/store.js'
import type { PubSub } from '../lib/pubsub.js'

const PRESENCE_USERS = ['苏晚晴', '陈慕远', '沈知夏', '顾言坤']

export function registerStreamRoutes(app: App, store: Store, pubsub: PubSub, cfg: ApiConfig): void {
  app.get('/api/stream', (c) => {
    // 认证：优先 Bearer header，其次 ?token=（EventSource 场景）
    const header = c.req.header('authorization') ?? ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : (c.req.query('token') ?? '')
    const session = token ? verifySession(token, cfg.authSecret) : null
    if (!session) {
      return c.json({ error: 'unauthorized' }, 401)
    }

    return streamSSE(c, async (stream) => {
      const unsubscribe = pubsub.subscribe((event) => {
        void stream.writeSSE({ event: event.type, data: JSON.stringify(event) })
      })

      void stream.writeSSE({
        event: 'connected',
        data: JSON.stringify({
          user: session.name,
          role: session.role,
          ts: new Date().toISOString(),
        }),
      })

      let tick = 0
      try {
        while (true) {
          await stream.sleep(15_000)
          tick++
          void stream.writeSSE({ event: 'heartbeat', data: JSON.stringify({ tick }) })

          // presence 仿真：模拟同事在线活动（协作实时性演示）
          if (tick % 2 === 0) {
            const rng = createRandom(Date.now() % 1_000_000)
            const count = 3 + Math.floor(rng() * 3)
            const online = [...PRESENCE_USERS].sort(() => rng() - 0.5).slice(0, count)
            void stream.writeSSE({
              event: 'presence',
              data: JSON.stringify({
                id: newId('evt'),
                type: 'presence',
                occurredAt: new Date().toISOString(),
                payload: { online, updatedAt: new Date().toISOString() },
              }),
            })
          }
        }
      } finally {
        unsubscribe()
        void store
      }
    })
  })
}
