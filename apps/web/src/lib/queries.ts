/**
 * 查询层 —— TanStack Query hooks（服务端状态）。
 * 数据提供者模式（继承自 Refine）：组件只声明数据依赖，缓存/重试/失效统一管理。
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'

import type {
  AiQueryResult,
  Alert,
  KpiDefinition,
  Paginated,
  SeriesPoint,
  SystemHealth,
  ThemePreference,
  User,
  Workflow,
  WorkflowRun,
} from '@aether/shared'

export interface DashboardPayload {
  kpis: KpiDefinition[]
  series: Record<string, SeriesPoint[]>
  systems: SystemHealth[]
  role: string
  generatedAt: string
}

export const qk = {
  dashboard: ['dashboard'] as const,
  alerts: (params: object) => ['alerts', params] as const,
  aiHistory: (page: number) => ['ai-history', page] as const,
  workflows: ['workflows'] as const,
  workflow: (id: string) => ['workflows', id] as const,
  users: (params: object) => ['users', params] as const,
  theme: ['theme'] as const,
}

/* ---------- 看板 ---------- */

export function useDashboard() {
  return useQuery({
    queryKey: qk.dashboard,
    queryFn: () => api.get<DashboardPayload>('/api/dashboard'),
    refetchInterval: 60_000,
    staleTime: 30_000,
  })
}

/* ---------- 告警 ---------- */

export interface AlertQueryParams {
  page?: number
  pageSize?: number
  severity?: string
  status?: string
  search?: string
  sortBy?: string
  sortOrder?: string
}

export function useAlerts(params: AlertQueryParams) {
  return useQuery({
    queryKey: qk.alerts(params),
    queryFn: () => api.get<Paginated<Alert>>('/api/alerts', params),
  })
}

export function useUpdateAlert() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: Alert['status'] }) =>
      api.patch<Alert>(`/api/alerts/${id}`, { status }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['alerts'] })
    },
  })
}

/* ---------- AI 查询 ---------- */

export function useAiQuery() {
  return useMutation({
    mutationFn: (input: { prompt: string; dataset?: string }) =>
      api.post<AiQueryResult>('/api/ai/query', input),
  })
}

export function useAiHistory(page = 1) {
  return useQuery({
    queryKey: qk.aiHistory(page),
    queryFn: () => api.get<Paginated<AiQueryResult>>('/api/ai/history', { page, pageSize: 8 }),
  })
}

/* ---------- 工作流 ---------- */

export function useWorkflows() {
  return useQuery({
    queryKey: qk.workflows,
    queryFn: () => api.get<Workflow[]>('/api/workflows'),
  })
}

export function useSaveWorkflow() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { id?: string; payload: Partial<Workflow> }) =>
      input.id
        ? api.put<Workflow>(`/api/workflows/${input.id}`, input.payload)
        : api.post<Workflow>('/api/workflows', input.payload),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['workflows'] })
    },
  })
}

export function useRunWorkflow() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.post<WorkflowRun>(`/api/workflows/${id}/run`),
    onSuccess: (_data, id) => {
      void qc.invalidateQueries({ queryKey: ['workflows'] })
      void qc.invalidateQueries({ queryKey: qk.workflow(id) })
    },
  })
}

/* ---------- 用户 ---------- */

export interface UserQueryParams {
  page?: number
  pageSize?: number
  role?: string
  search?: string
}

export function useUsers(params: UserQueryParams) {
  return useQuery({
    queryKey: qk.users(params),
    queryFn: () => api.get<Paginated<User>>('/api/users', params),
  })
}

export function useCreateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: unknown) => api.post<User>('/api/users', input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['users'] })
    },
  })
}

/* ---------- 主题 ---------- */

export function useThemePreference() {
  return useQuery({
    queryKey: qk.theme,
    queryFn: () => api.get<ThemePreference>('/api/settings/theme'),
    staleTime: Infinity,
  })
}

export function useSaveThemePreference() {
  return useMutation({
    mutationFn: (pref: ThemePreference) => api.put<ThemePreference>('/api/settings/theme', pref),
  })
}
