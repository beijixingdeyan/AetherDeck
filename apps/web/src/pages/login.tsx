import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import { Hexagon, Loader2, LogIn } from 'lucide-react'
import { useNavigate } from 'react-router'
import { loginSchema } from '@aether/shared'
import type { LoginRequest } from '@aether/shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { login } from '@/lib/api'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'
import { applyTheme } from '@/lib/theme'
import { cn } from '@/lib/cn'
import { toast } from '@/stores/toast'

const DEMO_ACCOUNTS = [
  { label: '管理员', email: 'admin@aether.local', password: 'admin123' },
  { label: '运维', email: 'operator@aether.local', password: 'ops123456' },
  { label: '分析师', email: 'analyst@aether.local', password: 'analyst123' },
  { label: '访客', email: 'viewer@aether.local', password: 'view1234' },
]

export function LoginPage() {
  const navigate = useNavigate()
  const signIn = useAuthStore((s) => s.signIn)
  const pref = useThemeStore((s) => s.pref)
  const [submitting, setSubmitting] = useState(false)

  const form = useForm<LoginRequest, unknown, LoginRequest>({
    resolver: zodResolver(loginSchema) as never,
    defaultValues: { email: '', password: '' },
  })

  useEffect(() => {
    applyTheme(pref)
  }, [pref])

  const submit = async (values: LoginRequest) => {
    setSubmitting(true)
    try {
      const res = await login(values.email, values.password)
      signIn(res.token, res.user as unknown as Parameters<typeof signIn>[1])
      toast.success('欢迎回来', `${res.user.name} 已登录`)
      navigate('/dashboard', { replace: true })
    } catch (e) {
      toast.error('登录失败', e instanceof Error ? e.message : '请检查邮箱与密码')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden p-4">
      {/* 背景光斑 */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2 }}
        className="pointer-events-none absolute inset-0"
        aria-hidden
      >
        <motion.div
          className="absolute -top-32 left-[12%] h-[480px] w-[480px] rounded-full blur-[130px]"
          style={{ background: 'var(--primary-glass)' }}
          animate={{ x: [0, 40, 0], y: [0, 24, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute right-[8%] bottom-[-20%] h-[420px] w-[420px] rounded-full blur-[120px]"
          style={{ background: 'color-mix(in oklch, var(--accent) 10%, transparent)' }}
          animate={{ x: [0, -36, 0], y: [0, -20, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="glass-strong relative w-full max-w-md rounded-3xl border p-8 shadow-[var(--shadow-4)]"
      >
        <div className="mb-8 flex flex-col items-center text-center">
          <motion.span
            whileHover={{ rotate: 45 }}
            transition={{ type: 'spring', stiffness: 200, damping: 14 }}
            className="text-gradient mb-3"
          >
            <Hexagon size={44} />
          </motion.span>
          <h1 className="text-2xl font-bold text-foreground">
            Aether<span className="text-primary">Deck</span>
          </h1>
          <p className="mt-1 text-sm text-muted">AI 数据运营指挥中心 · 2026</p>
        </div>

        <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-4">
          <Input
            label="邮箱"
            type="email"
            placeholder="you@aether.local"
            autoComplete="email"
            {...form.register('email')}
            error={form.formState.errors.email?.message}
          />
          <Input
            label="密码"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            {...form.register('password')}
            error={form.formState.errors.password?.message}
          />
          <Button type="submit" size="lg" disabled={submitting} full data-testid="login-submit">
            {submitting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                正在校验…
              </>
            ) : (
              <>
                <LogIn size={15} />
                登录
              </>
            )}
          </Button>
        </form>

        <div className="mt-6">
          <p className="mb-2 text-center text-xs text-faint">
            演示账号（仅用于本机演示，切勿用于生产）
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((a, i) => (
              <motion.button
                key={a.email}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.06 }}
                onClick={() => {
                  form.setValue('email', a.email)
                  form.setValue('password', a.password)
                }}
                className={cn(
                  'focus-ring rounded-xl border border-line bg-surface px-3 py-2 text-left transition-colors hover:border-primary/50',
                )}
              >
                <span className="block text-xs font-semibold text-foreground">{a.label}</span>
                <span className="block truncate text-[10px] text-faint">{a.email}</span>
              </motion.button>
            ))}
          </div>
        </div>
      </motion.div>

      <p className="relative mt-6 text-center text-[11px] text-faint">
        RBAC 四角色 · AI 本地推理引擎 · 可视化流程编排 —— 演示工程，安全部署请见 README
      </p>
    </div>
  )
}
