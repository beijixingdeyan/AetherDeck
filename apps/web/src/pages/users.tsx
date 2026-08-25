import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import { KeyRound, ShieldCheck, UserPlus } from 'lucide-react'
import { ROLES_DEFINITIONS, userUpsertSchema } from '@aether/shared'
import type { UserUpsertInput } from '@aether/shared'
import { PageMotion } from '@/components/layout/app-shell'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DataTable } from '@/components/ui/data-table'
import type { Column } from '@/components/ui/data-table'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { SkeletonText } from '@/components/ui/skeleton'
import { useCreateUser, useUsers } from '@/lib/queries'
import { useAuthStore } from '@/stores/auth'
import { toast } from '@/stores/toast'

import type { Role, User } from '@aether/shared'

const ROLE_LABEL: Record<Role, string> = {
  admin: '管理员',
  operator: '运维',
  analyst: '分析师',
  viewer: '访客',
}
const ROLE_TONE: Record<Role, 'primary' | 'info' | 'warning' | 'neutral'> = {
  admin: 'primary',
  operator: 'info',
  analyst: 'warning',
  viewer: 'neutral',
}

export function UsersPage() {
  const user = useAuthStore((s) => s.user)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [createOpen, setCreateOpen] = useState(false)

  const { data, isLoading } = useUsers({
    page: 1,
    pageSize: 50,
    search: search || undefined,
    role: roleFilter || undefined,
  })
  const create = useCreateUser()

  const columns = useMemo<Column<User>[]>(
    () => [
      { key: 'name', title: '用户', render: (u) => <UserCell user={u} /> },
      { key: 'email', title: '邮箱', render: (u) => <span className="text-muted">{u.email}</span> },
      {
        key: 'role',
        title: '角色',
        render: (u) => (
          <Badge tone={ROLE_TONE[u.role]} dot>
            {ROLE_LABEL[u.role]}
          </Badge>
        ),
      },
      { key: 'team', title: '团队', render: (u) => <span className="text-muted">{u.team}</span> },
      {
        key: 'status',
        title: '状态',
        render: (u) => (
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${u.status === 'active' ? 'text-success' : 'text-muted'}`}
          >
            <span
              className="status-dot"
              style={{ background: u.status === 'active' ? 'var(--success)' : 'var(--text-faint)' }}
            />
            {u.status === 'active' ? '启用' : '禁用'}
          </span>
        ),
      },
      {
        key: 'lastActiveAt',
        title: '最后活跃',
        render: (u) => (
          <span className="text-xs text-faint">
            {u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleDateString('zh-CN') : '—'}
          </span>
        ),
      },
    ],
    [],
  )

  const form = useForm<UserUpsertInput>({
    resolver: zodResolver(userUpsertSchema),
    defaultValues: { name: '', email: '', password: '', role: 'viewer', team: '' },
  })

  const submit = (values: UserUpsertInput) => {
    create.mutate(values, {
      onSuccess: () => {
        toast.success('用户已创建', values.email)
        setCreateOpen(false)
        form.reset()
      },
      onError: (e) => toast.error('创建失败', e.message),
    })
  }

  if (!user || (user.role !== 'admin' && user.role !== 'operator')) {
    return (
      <PageMotion>
        <Card className="mt-8">
          <EmptyState
            variant="shield"
            title="无权访问"
            description="用户管理需要 users:read（admin / operator）权限"
          />
        </Card>
      </PageMotion>
    )
  }

  return (
    <PageMotion>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground">
            <span className="text-gradient">用户与权限</span>
          </h1>
          <p className="mt-1 text-sm text-muted">RBAC 角色隔离 · 字段级可见性 · 动态菜单</p>
        </div>
        {user.role === 'admin' && (
          <Button onClick={() => setCreateOpen(true)} data-testid="create-user-btn">
            <UserPlus size={15} />
            新建用户
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="p-4 xl:col-span-2">
          <div className="mb-3 flex flex-wrap gap-2">
            <Input
              className="w-56"
              placeholder="搜索姓名 / 邮箱"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-10 rounded-lg border border-line bg-surface px-3 text-sm outline-none focus:border-primary"
            >
              <option value="">全部角色</option>
              {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          </div>
          {isLoading ? (
            <SkeletonText lines={6} />
          ) : (
            <DataTable
              columns={columns}
              rows={data?.data ?? []}
              rowKey={(u) => u.id}
              meta={data?.meta}
              emptyTitle="没有匹配的用户"
            />
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck size={17} className="text-primary" />
            <h3 className="text-sm font-semibold text-foreground">角色与权限矩阵</h3>
          </div>
          {ROLES_DEFINITIONS.map((r) => (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.06 * roleIdx(r.id) }}
              className="rounded-xl border border-line bg-surface p-3"
            >
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">{r.label}</span>
                <Badge tone={ROLE_TONE[r.id]}>
                  {r.defaultScope === 'all'
                    ? '全量数据'
                    : r.defaultScope === 'team'
                      ? '团队数据'
                      : '本人数据'}
                </Badge>
              </div>
              <p className="text-xs leading-relaxed text-muted">{r.description}</p>
              <p className="mt-1.5 font-mono text-[10px] text-faint">
                {r.permissions.length} 项权限
              </p>
            </motion.div>
          ))}
          <div className="mt-auto rounded-xl bg-primary-soft/50 p-3 text-xs leading-relaxed text-muted">
            <div className="mb-1 flex items-center gap-1.5 font-medium text-foreground">
              <KeyRound size={13} className="text-primary" />
              字段级可见性（FIELD_VISIBILITY）
            </div>
            普通角色访问告警列表时，`description` / `tags` 等字段会被 `applyFieldMask`
            按角色白名单过滤 —— 前后端复用同一套 RBAC 契约。
          </div>
        </Card>
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="新建用户"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button onClick={form.handleSubmit(submit)} disabled={create.isPending}>
              {create.isPending ? '创建中…' : '创建'}
            </Button>
          </>
        }
      >
        <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-3">
          <Input
            label="姓名"
            {...form.register('name')}
            placeholder="张三"
            error={form.formState.errors.name?.message}
          />
          <Input
            label="邮箱"
            {...form.register('email')}
            placeholder="user@aether.local"
            error={form.formState.errors.email?.message}
          />
          <Input
            label="初始密码"
            type="password"
            {...form.register('password')}
            placeholder="至少 8 位"
            error={form.formState.errors.password?.message}
          />
          <Input label="团队" {...form.register('team')} placeholder="基础设施组" />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-foreground">角色</span>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => form.setValue('role', r)}
                  className={`focus-ring rounded-full border px-3 py-1.5 text-xs transition-colors ${
                    form.watch('role') === r
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-line text-muted hover:border-line-strong'
                  }`}
                >
                  {ROLE_LABEL[r]}
                </button>
              ))}
            </div>
          </div>
        </form>
      </Modal>
    </PageMotion>
  )
}

function roleIdx(role: Role): number {
  return (['admin', 'operator', 'analyst', 'viewer'] as const).indexOf(role) + 1
}

function UserCell({ user }: { user: User }) {
  return (
    <span className="flex items-center gap-2.5">
      <Avatar name={user.name} size="sm" />
      <span className="font-medium text-foreground">{user.name}</span>
    </span>
  )
}
