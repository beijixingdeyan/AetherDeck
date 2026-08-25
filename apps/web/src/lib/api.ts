/**
 * API 客户端 —— fetch 封装（Bearer 注入 / 401 跳登录 / 统一错误）。
 * baseURL 来自 VITE_API_BASE（默认同源 /api，开发时由 Vite proxy 转发）。
 */
import { useAuthStore } from '@/stores/auth'

const BASE = import.meta.env.VITE_API_BASE ?? ''

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('content-type')) {
    headers.set('content-type', 'application/json')
  }
  if (token) headers.set('authorization', `Bearer ${token}`)

  const res = await fetch(`${BASE}${path}`, { ...init, headers })
  if (res.status === 401) {
    useAuthStore.getState().signOut()
    if (!location.pathname.startsWith('/login')) location.assign('/login')
    throw new ApiError(401, '登录已过期')
  }
  if (!res.ok) {
    let message = `请求失败 (${res.status})`
    try {
      const body = (await res.json()) as { message?: string }
      if (body.message) message = body.message
    } catch {
      /* 非 JSON 响应 */
    }
    throw new ApiError(res.status, message)
  }
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

function buildQuery(params?: Record<string, unknown> | object): string {
  if (!params || typeof params !== 'object') return ''
  const usp = new URLSearchParams()
  for (const [k, v] of Object.entries(params as Record<string, unknown>)) {
    if (v !== undefined && v !== null && v !== '') usp.set(k, String(v))
  }
  const s = usp.toString()
  return s ? `?${s}` : ''
}

export const api = {
  get: <T>(path: string, params?: object) => request<T>(`${path}${buildQuery(params)}`),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
}

/** 登录（无 token 的裸请求） */
export async function login(email: string, password: string): Promise<LoginPayload> {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null
    throw new ApiError(res.status, body?.message ?? '登录失败')
  }
  return (await res.json()) as LoginPayload
}

interface LoginPayload {
  token: string
  user: { id: string; name: string; role: string; team: string; avatar?: string }
  expiresAt: string
  redirectTo: string
}
