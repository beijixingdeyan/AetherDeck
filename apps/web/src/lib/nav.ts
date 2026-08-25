import {
  Activity,
  LayoutDashboard,
  Settings,
  Sparkles,
  Users,
  Workflow as WorkflowIcon,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import type { Permission } from '@aether/shared'

export interface NavItem {
  id: string
  label: string
  path: string
  icon: LucideIcon
  permission: Permission
  description: string
}

/** 侧边栏导航（与后端 RBAC 权限点一一对应，按角色动态过滤） */
export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: '指挥看板',
    path: '/dashboard',
    icon: LayoutDashboard,
    permission: 'dashboard:read',
    description: 'KPI 全景与趋势',
  },
  {
    id: 'monitoring',
    label: '实时告警中心',
    path: '/monitoring',
    icon: Activity,
    permission: 'monitoring:read',
    description: '5000+ 告警虚拟滚动',
  },
  {
    id: 'ai.query',
    label: 'AI 数据探索',
    path: '/ai-explorer',
    icon: Sparkles,
    permission: 'ai.query:read',
    description: '自然语言 → 报表',
  },
  {
    id: 'workflows',
    label: '流程编排',
    path: '/workflows',
    icon: WorkflowIcon,
    permission: 'workflows:read',
    description: '拖拽式自动化',
  },
  {
    id: 'users',
    label: '用户与权限',
    path: '/users',
    icon: Users,
    permission: 'users:read',
    description: 'RBAC 管理',
  },
  {
    id: 'settings',
    label: '设置与主题',
    path: '/settings',
    icon: Settings,
    permission: 'settings:read',
    description: '主题与偏好',
  },
]

export function findNavByPath(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((n) => pathname.startsWith(n.path))
}
