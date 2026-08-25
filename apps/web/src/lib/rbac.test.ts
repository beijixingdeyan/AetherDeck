import { describe, expect, it } from 'vitest'
import { can, routesForRole, visibleFields, ROLES_DEFINITIONS } from '@aether/shared'
import { NAV_ITEMS } from '@/lib/nav'

describe('RBAC contract integration', () => {
  it('every nav route maps to a backend-resolvable resource permission', () => {
    for (const item of NAV_ITEMS) {
      // nav permission like `users:read` — the resource part must be a known Resource
      const resource = item.permission.split(':')[0]
      expect(
        ROLES_DEFINITIONS.some((d) => d.permissions.some((p) => p.startsWith(`${resource}:`))),
      ).toBe(true)
    }
  })

  it('admin can do everything, viewer has read-only dashboard/monitoring/alerts', () => {
    expect(can('admin', 'users:delete')).toBe(true)
    expect(can('viewer', 'alerts:read')).toBe(true)
    expect(can('viewer', 'alerts:update')).toBe(false)
    expect(can('operator', 'alerts:update')).toBe(true)
  })

  it('routesForRole returns only allowed resources', () => {
    const routes = routesForRole('viewer')
    expect(routes).toContain('dashboard')
    expect(routes).toContain('monitoring')
    expect(routes).toContain('alerts')
    expect(routes).not.toContain('users')
    expect(routes).not.toContain('settings')
  })

  it('field visibility whitelist applies to non-admin roles', () => {
    const v = visibleFields('viewer', 'alerts')
    // viewer must never see description or tags
    expect(v).toBeDefined()
    expect(v).not.toContain('description')
    expect(v).not.toContain('tags')
    const analyst = visibleFields('analyst', 'alerts')
    expect(analyst).not.toContain('tags')
  })
})
