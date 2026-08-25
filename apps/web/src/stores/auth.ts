import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { PublicUser, Role } from '@aether/shared'

interface AuthState {
  token: string | null
  user: (PublicUser & { email?: string }) | null
  signIn: (token: string, user: PublicUser) => void
  setUser: (user: PublicUser) => void
  signOut: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      signIn: (token, user) => set({ token, user }),
      setUser: (user) => set({ user }),
      signOut: () => set({ token: null, user: null }),
    }),
    { name: 'aether.auth.v1' },
  ),
)

/** 便捷判定：当前角色是否具备权限点 */
export function useCan(permission: `${Role extends string ? string : never}`): boolean {
  const user = useAuthStore((s) => s.user)
  if (!user) return false
  if (user.role === 'admin') return true
  return ROLE_VIEW[user.role]?.includes(permission as Role) ?? false
}

// 本地菜单/能力白名单（与后端 shared/rbac.ts ROLE_PERMISSIONS 保持一致）
const ROLE_VIEW: Record<Role, string[]> = {
  admin: ['*'],
  operator: [
    'dashboard:read',
    'monitoring:read',
    'monitoring:update',
    'alerts:read',
    'alerts:update',
    'alerts:execute',
    'ai.query:read',
    'ai.query:execute',
    'workflows:read',
    'workflows:execute',
    'settings:read',
    'settings:update',
  ],
  analyst: [
    'dashboard:read',
    'monitoring:read',
    'alerts:read',
    'ai.query:read',
    'ai.query:execute',
    'workflows:read',
    'workflows:create',
    'workflows:update',
  ],
  viewer: ['dashboard:read', 'monitoring:read', 'alerts:read', 'ai.query:read', 'workflows:read'],
}
