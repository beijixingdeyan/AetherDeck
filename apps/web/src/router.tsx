import { createBrowserRouter, Navigate } from 'react-router'
import { AppShell } from '@/components/layout/app-shell'
import { useAuthStore } from '@/stores/auth'
import { DashboardPage } from '@/pages/dashboard'
import { ExplorerPage } from '@/pages/explorer'
import { LoginPage } from '@/pages/login'
import { MonitoringPage } from '@/pages/monitoring'
import { NotFoundPage } from '@/pages/not-found'
import { SettingsPage } from '@/pages/settings'
import { UsersPage } from '@/pages/users'
import { WorkflowsPage } from '@/pages/workflows'

/** 路由守卫：未登录跳转登录页 */
function ProtectedLayout() {
  const token = useAuthStore((s) => s.token)
  if (!token) return <Navigate to="/login" replace />
  return <AppShell />
}

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: <ProtectedLayout />,
    errorElement: <NotFoundPage />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'monitoring', element: <MonitoringPage /> },
      { path: 'ai-explorer', element: <ExplorerPage /> },
      { path: 'workflows', element: <WorkflowsPage /> },
      { path: 'users', element: <UsersPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
