/**
 * useSSE —— EventSource 订阅层（实时告警 / presence / 运行事件）。
 * 自动重连（EventSource 原生），token 经 query 参数传递（浏览器限制）。
 */
import { useEffect, useRef, useState } from 'react'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { useToastStore } from '@/stores/toast'

import type { Alert, RealtimeEvent } from '@aether/shared'

export interface SseState {
  connected: boolean
  lastEventAt: string | null
}

export function useSse(): SseState {
  const token = useAuthStore((s) => s.token)
  const setPresenceUsers = useUiStore((s) => s.setPresenceUsers)
  const pushToast = useToastStore((s) => s.push)
  const [connected, setConnected] = useState(false)
  const [lastEventAt, setLastEventAt] = useState<string | null>(null)
  const esRef = useRef<EventSource | null>(null)

  useEffect(() => {
    if (!token) return
    const es = new EventSource(`/api/stream?token=${encodeURIComponent(token)}`)
    esRef.current = es

    es.onopen = () => {
      if (esRef.current !== es) return // 已被更新的连接取代（StrictMode 双挂载竞态）
      setConnected(true)
      setLastEventAt(new Date().toISOString())
    }
    es.onerror = () => {
      if (esRef.current !== es) return
      setConnected(false)
    }

    const onEvent = (type: string) => (ev: MessageEvent<string>) => {
      setConnected(true)
      setLastEventAt(new Date().toISOString())
      if (type === 'presence' || type === 'heartbeat' || type === 'connected') {
        try {
          const data = JSON.parse(ev.data) as RealtimeEvent
          if (data.type === 'presence') {
            const payload = data.payload as { online: string[] }
            setPresenceUsers(payload.online ?? [])
          }
        } catch {
          /* 忽略非 JSON */
        }
        return
      }
      if (type === 'alert') {
        try {
          const data = JSON.parse(ev.data) as RealtimeEvent<Alert>
          const alert = data.payload
          pushToast(
            alert.severity === 'critical' || alert.severity === 'high' ? 'warning' : 'info',
            `新告警：${alert.title}`,
            alert.source,
            6000,
          )
        } catch {
          /* noop */
        }
      }
    }

    es.addEventListener('alert', onEvent('alert'))
    es.addEventListener('run', onEvent('run'))
    es.addEventListener('presence', onEvent('presence'))
    es.addEventListener('connected', onEvent('connected'))
    es.addEventListener('heartbeat', onEvent('heartbeat'))

    return () => {
      esRef.current = null // 先标记失效，避免 close() 触发的 onerror 误写 connected
      es.close()
    }
  }, [token, pushToast, setPresenceUsers])

  return { connected, lastEventAt }
}
