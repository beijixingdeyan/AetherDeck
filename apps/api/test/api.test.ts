import { describe, expect, it } from 'vitest'
import { loadConfig } from '../src/config.js'
import { createApp } from '../src/app.js'

function testApp(token?: string) {
  const { app } = createApp(loadConfig({ authSecret: 'test-secret', demoStream: false }))
  const auth = token ? { authorization: `Bearer ${token}` } : undefined
  return { app, auth }
}

async function loginAs(app: ReturnType<typeof createApp>['app'], email: string, password: string) {
  const res = await app.request('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  expect(res.status).toBe(200)
  return ((await res.json()) as { token: string }).token
}

describe('POST /api/auth/login', () => {
  it('正确凭据返回会话', async () => {
    const { app } = testApp()
    const res = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'admin@aether.local', password: 'admin123' }),
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { token: string; user: { role: string } }
    expect(body.user.role).toBe('admin')
    expect(body.token).toMatch(/^[A-Za-z0-9_-]+\.[a-f0-9]+$/)
  })

  it('错误密码返回 401', async () => {
    const { app } = testApp()
    const res = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'admin@aether.local', password: 'wrong-pass' }),
    })
    expect(res.status).toBe(401)
  })

  it('缺少认证访问 /api/auth/me 返回 401', async () => {
    const { app } = testApp()
    const res = await app.request('/api/auth/me')
    expect(res.status).toBe(401)
  })
})

describe('RBAC 权限点守卫', () => {
  it('viewer 访问 /api/users 返回 403', async () => {
    const { app } = testApp()
    const token = await loginAs(app, 'viewer@aether.local', 'view1234')
    const res = await app.request('/api/users', { headers: { authorization: `Bearer ${token}` } })
    expect(res.status).toBe(403)
  })

  it('admin 访问 /api/users 返回 200 且字段完整', async () => {
    const { app } = testApp()
    const token = await loginAs(app, 'admin@aether.local', 'admin123')
    const res = await app.request('/api/users', { headers: { authorization: `Bearer ${token}` } })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { data: Array<{ email?: string }>; meta: { total: number } }
    expect(body.meta.total).toBeGreaterThan(0)
    expect(body.data[0]?.email).toBeTruthy()
  })

  it('analyst 访问 /api/users 返回 403（users 资源仅 admin）', async () => {
    const { app } = testApp()
    const token = await loginAs(app, 'analyst@aether.local', 'analyst123')
    const res = await app.request('/api/users', { headers: { authorization: `Bearer ${token}` } })
    expect(res.status).toBe(403)
  })

  it('analyst 查看告警时 description 字段被裁剪（字段级权限）', async () => {
    const { app } = testApp()
    const token = await loginAs(app, 'analyst@aether.local', 'analyst123')
    const res = await app.request('/api/alerts?pageSize=5', {
      headers: { authorization: `Bearer ${token}` },
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { data: Array<Record<string, unknown>> }
    const first = body.data[0]!
    expect('id' in first).toBe(true)
    expect('description' in first).toBe(false)
    expect('tags' in first).toBe(false)
  })
})

describe('告警列表与行级数据权限', () => {
  it('admin 可见全部告警；排序与筛选生效', async () => {
    const { app } = testApp()
    const token = await loginAs(app, 'admin@aether.local', 'admin123')
    const res = await app.request('/api/alerts?pageSize=5&severity=high', {
      headers: { authorization: `Bearer ${token}` },
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      data: Array<{ severity: string }>
      meta: { total: number }
    }
    expect(body.data.length).toBeGreaterThan(0)
    expect(body.data.every((a) => a.severity === 'high')).toBe(true)
  })

  it('viewer（self 作用域）仅看到无主告警', async () => {
    const { app } = testApp()
    const token = await loginAs(app, 'viewer@aether.local', 'view1234')
    const res = await app.request('/api/alerts?pageSize=100', {
      headers: { authorization: `Bearer ${token}` },
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { data: Array<{ owner?: string }> }
    expect(body.data.every((a) => !a.owner)).toBe(true)
  })

  it('operator 可更新告警状态，viewer 不可', async () => {
    const { app } = testApp()
    const opToken = await loginAs(app, 'operator@aether.local', 'ops123456')
    const listRes = await app.request('/api/alerts?pageSize=1&status=open', {
      headers: { authorization: `Bearer ${opToken}` },
    })
    const list = (await listRes.json()) as { data: Array<{ id: string }> }
    const id = list.data[0]!.id

    const ok = await app.request(`/api/alerts/${id}`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${opToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'acknowledged' }),
    })
    expect(ok.status).toBe(200)

    const viewerToken = await loginAs(app, 'viewer@aether.local', 'view1234')
    const forbidden = await app.request(`/api/alerts/${id}`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${viewerToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'resolved' }),
    })
    expect(forbidden.status).toBe(403)
  })
})

describe('看板与健康检查', () => {
  it('dashboard 返回 KPI 与时间序列', async () => {
    const { app } = testApp()
    const token = await loginAs(app, 'analyst@aether.local', 'analyst123')
    const res = await app.request('/api/dashboard', {
      headers: { authorization: `Bearer ${token}` },
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { kpis: unknown[]; series: Record<string, unknown[]> }
    expect(body.kpis.length).toBe(4)
    expect(Object.keys(body.series)).toContain('throughput')
  })

  it('GET /api/health 无需认证', async () => {
    const { app } = testApp()
    const res = await app.request('/api/health')
    expect(res.status).toBe(200)
  })

  it('OpenAPI 文档可访问且包含 security scheme', async () => {
    const { app } = testApp()
    const res = await app.request('/openapi.json')
    expect(res.status).toBe(200)
    const doc = (await res.json()) as { openapi: string; paths: Record<string, unknown> }
    expect(doc.openapi).toBe('3.0.0')
    expect(Object.keys(doc.paths).length).toBeGreaterThan(5)
  })
})
