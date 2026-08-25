/**
 * AetherDeck API 服务入口。
 * 启动前请先完成 `pnpm --filter @aether/shared build`（依赖解析）。
 */
import { serve } from '@hono/node-server'
import { config } from './config.js'
import { createApp } from './app.js'
import { createRandom, pick } from './lib/random.js'

import type { Alert } from '@aether/shared'

const { app, pubsub, store } = createApp(config)

/** 演示实时流：周期性生成新告警并推送 SSE（DEMO_STREAM=on 时启用） */
function startDemoStream(): void {
  const templates: Array<Pick<Alert, 'title' | 'description' | 'severity' | 'source' | 'tags'>> = [
    {
      title: 'api-gateway 错误率瞬时抬升',
      description: '最近 1 分钟错误率 2.1%，已接近告警阈值，持续观察。',
      severity: 'high',
      source: 'api-gateway',
      tags: ['网关'],
    },
    {
      title: 'cache 节点内存水位上升',
      description: 'redis-node-3 内存使用率 82%，触发扩容评估流程。',
      severity: 'medium',
      source: 'api-gateway',
      tags: ['缓存', '容量'],
    },
    {
      title: '数据同步任务延迟',
      description: 'binlog 同步 lag 1,204ms，未超阈值，自动关注。',
      severity: 'low',
      source: 'data-lake',
      tags: ['同步'],
    },
    {
      title: '支付成功率低于 99.5%',
      description: '支付服务成功率 99.2%，已触发 SLA 提醒，请关注灰度链路。',
      severity: 'high',
      source: 'payment-gw',
      tags: ['支付', 'SLA'],
    },
  ]

  const emitAlert = () => {
    const rng = createRandom(Date.now() % 1_000_000)
    const tpl = pick(rng, templates)
    const alert: Alert = {
      id: `al_${Date.now().toString(36)}`,
      title: tpl.title,
      description: tpl.description,
      severity: tpl.severity,
      status: 'open',
      source: tpl.source,
      tags: tpl.tags,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    store.pushAlert(alert)
    pubsub.publish({ id: alert.id, type: 'alert', payload: alert, occurredAt: alert.createdAt })
  }

  const emitRun = () => {
    const wf = store.listWorkflows()[0]
    if (!wf) return
    pubsub.publish({
      id: `run_${Date.now().toString(36)}`,
      type: 'run',
      payload: { workflowId: wf.id, status: 'success', startedAt: new Date().toISOString() },
      occurredAt: new Date().toISOString(),
    })
  }

  // 首次连接 8s 后即有演示事件，之后每 47s 新告警、每 130s 模拟一次工作流运行
  setTimeout(emitAlert, 8_000)
  setInterval(emitAlert, 47_000)
  setInterval(emitRun, 130_000)
  console.log('[aether-api] demo stream enabled (DEMO_STREAM=on)')
}

if (config.demoStream) {
  startDemoStream()
}

serve(
  {
    fetch: app.fetch,
    port: config.port,
    hostname: config.host,
  },
  (info) => {
    console.log(`[aether-api] listening on http://${config.host}:${info.port}`)
    console.log(`[aether-api] OpenAPI docs:  http://localhost:${info.port}/docs`)
  },
)
