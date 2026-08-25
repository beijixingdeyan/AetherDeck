/**
 * 轻量发布订阅 —— SSE 实时事件中枢（告警、工作流运行、在线协作 presence）。
 * 生产环境可替换为 Redis Pub/Sub + 多实例横向扩展。
 */
import type { RealtimeEvent } from '@aether/shared'

type Listener = (event: RealtimeEvent) => void

export class PubSub {
  private listeners = new Set<Listener>()

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  publish(event: RealtimeEvent): void {
    for (const l of this.listeners) {
      try {
        l(event)
      } catch {
        // 单订阅者异常不影响其他订阅者
      }
    }
  }

  get size(): number {
    return this.listeners.size
  }
}
