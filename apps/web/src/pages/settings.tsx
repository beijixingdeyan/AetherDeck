import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Moon, Palette, RotateCcw, Sun } from 'lucide-react'
import { PALETTE_PRESETS, applyTheme, resolveMode } from '@/lib/theme'
import { themePreferenceSchema } from '@aether/shared'
import type { ThemePreference } from '@aether/shared'
import { PageMotion } from '@/components/layout/app-shell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { useThemeStore } from '@/stores/theme'
import { useSaveThemePreference, useThemePreference } from '@/lib/queries'
import { toast } from '@/stores/toast'
import { cn } from '@/lib/cn'

function clampHue(n: number): number {
  return Math.min(360, Math.max(0, Math.round(n)))
}

/** 设置页：主题配置器（OKLCh 色相旋钮 + 玻璃强度 + 密度 + 动效） */
export function SettingsPage() {
  const pref = useThemeStore((s) => s.pref)
  const setPref = useThemeStore((s) => s.setPref)
  const saveTheme = useSaveThemePreference()
  const serverTheme = useThemePreference()

  const dark = resolveMode(pref.mode) === 'dark'

  const patch = (p: Partial<ThemePreference>) => {
    const next = { ...pref, ...p }
    setPref(next)
    applyTheme(next)
  }

  const persist = () => {
    saveTheme.mutate(pref, {
      onSuccess: () => toast.success('主题已保存', '偏好已同步到服务端'),
      onError: (e) => toast.error('保存失败', e.message),
    })
  }

  const valid = useMemo(() => themePreferenceSchema.safeParse(pref).success, [pref])

  const previewDensity = pref.density === 'compact' ? 'py-1.5' : 'py-3'
  const glassLabel =
    pref.glassIntensity === 'strong'
      ? '毛玻璃'
      : pref.glassIntensity === 'medium'
        ? '半透明毛玻璃'
        : '极简'

  return (
    <PageMotion>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground">
            <span className="text-gradient">设置与主题</span>
          </h1>
          <p className="mt-1 text-sm text-muted">
            OKLCh 色彩空间主题配置 · 实时预览 · 服务端持久化
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() =>
            patch({
              mode: 'light',
              hue: 205,
              accentHue: 265,
              density: 'comfortable',
              glassIntensity: 'medium',
              reducedMotion: false,
            })
          }
        >
          <RotateCcw size={15} />
          恢复默认
        </Button>
        <Button onClick={persist} disabled={!valid || saveTheme.isPending}>
          保存主题
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* 基础外观 */}
        <Card className="flex flex-col gap-5 p-5">
          <SectionTitle icon={<Palette size={16} />} title="外观模式" />
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => patch({ mode: 'light' })}
              className={cn(
                'focus-ring flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-medium transition-all',
                !dark
                  ? 'border-primary bg-primary-soft text-primary'
                  : 'border-line text-muted hover:border-line-strong',
              )}
            >
              <Sun size={16} /> 亮色
            </button>
            <button
              onClick={() => patch({ mode: 'dark' })}
              className={cn(
                'focus-ring flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-medium transition-all',
                dark
                  ? 'border-primary bg-primary-soft text-primary'
                  : 'border-line text-muted hover:border-line-strong',
              )}
            >
              <Moon size={16} /> 暗色
            </button>
          </div>

          <div className="flex flex-col gap-3">
            <SectionTitle icon={<Palette size={16} />} title="品牌色调（OKLCh 色相）" />
            <div className="flex flex-wrap gap-2">
              {PALETTE_PRESETS.map((p) => (
                <motion.button
                  key={p.id}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => patch({ hue: p.hue, accentHue: p.accentHue })}
                  className="focus-ring flex flex-col items-center gap-1 rounded-lg p-1.5"
                >
                  <span
                    className={cn(
                      'relative h-9 w-9 rounded-full border-2 shadow-[var(--shadow-1)]',
                      pref.hue === p.hue && pref.accentHue === p.accentHue
                        ? 'border-primary'
                        : 'border-transparent',
                    )}
                    style={{
                      background: `linear-gradient(135deg, oklch(0.72 0.16 ${p.hue}), oklch(0.68 0.16 ${p.accentHue}))`,
                    }}
                  />
                  <span className="text-[10px] text-faint">{p.label}</span>
                </motion.button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FieldSlider
              label="主色相"
              value={pref.hue}
              min={0}
              max={360}
              onChange={(v) => patch({ hue: v })}
            />
            <FieldSlider
              label="强调色相"
              value={pref.accentHue}
              min={0}
              max={360}
              onChange={(v) => patch({ accentHue: v })}
            />
          </div>
        </Card>

        {/* 质感与动效 */}
        <Card className="flex flex-col gap-5 p-5">
          <SectionTitle icon={<Palette size={16} />} title="玻璃质感" />
          <div className="grid grid-cols-3 gap-2">
            {[
              { v: 'subtle' as const, label: '极简' },
              { v: 'medium' as const, label: '半透明' },
              { v: 'strong' as const, label: '毛玻璃' },
            ].map((o) => (
              <button
                key={o.v}
                onClick={() => patch({ glassIntensity: o.v })}
                className={cn(
                  'focus-ring rounded-xl border py-2.5 text-xs font-medium transition-all',
                  pref.glassIntensity === o.v
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-line text-muted hover:border-line-strong',
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-faint">
            当前：{glassLabel}（blur / opacity 由 --glass-* CSS 变量与 data-glass 驱动）
          </p>

          <SectionTitle icon={<Palette size={16} />} title="密度与动效" />
          <div className="grid grid-cols-2 gap-2">
            {[
              { v: 'compact' as const, label: '紧凑' },
              { v: 'comfortable' as const, label: '舒适' },
            ].map((o) => (
              <button
                key={o.v}
                onClick={() => patch({ density: o.v })}
                className={cn(
                  'focus-ring rounded-xl border py-2.5 text-xs font-medium transition-all',
                  pref.density === o.v
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-line text-muted hover:border-line-strong',
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
          <Switch
            checked={pref.reducedMotion}
            onCheckedChange={(v) => patch({ reducedMotion: v })}
            label="减少动效"
            description="关闭视差 / 重复循环动画（WCAG 2.3.3）"
          />

          {/* 实时预览 */}
          <SectionTitle icon={<Palette size={16} />} title="实时预览" />
          <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  'flex-1 rounded-xl bg-primary text-center text-sm font-medium text-white',
                  previewDensity,
                )}
              >
                主要按钮 · 按钮按压回弹
              </span>
              <span
                className="flex-1 rounded-xl text-center text-sm text-foreground"
                style={{ background: 'var(--surface-2)' }}
              >
                次级按钮
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone="primary" dot>
                在线 · {pref.hue}°
              </Badge>
              <Badge tone="success" dot>
                正常
              </Badge>
              <span className="text-xs text-faint">{new Date().toLocaleTimeString('zh-CN')}</span>
            </div>
            <div className="status-dot pulse-dot" style={{ background: 'var(--primary)' }} />
          </div>
        </Card>
      </div>

      {serverTheme.isLoading && <p className="mt-3 text-xs text-faint">服务端偏好：读取中…</p>}
      {serverTheme.isSuccess && serverTheme.data && (
        <p className="mt-3 text-xs text-faint">
          服务端偏好：{serverTheme.data.mode} · {serverTheme.data.hue}° · density=
          {serverTheme.data.density}（本地未保存时使用本地值，保存后覆盖）
        </p>
      )}
      <input type="hidden" data-testid="theme-mode" value={pref.mode} />
    </PageMotion>
  )
}

function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
      <span className="text-primary">{icon}</span>
      {title}
    </h3>
  )
}

function FieldSlider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (v: number) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          onChange={(e) => onChange(clampHue(Number(e.target.value)))}
          className="w-16 rounded-md border border-line bg-surface px-2 py-1 text-right text-xs outline-none focus:border-primary"
        />
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(clampHue(Number(e.target.value)))}
        className="hue-slider w-full"
        style={{
          accentColor: `oklch(0.7 0.16 ${value})`,
        }}
      />
    </div>
  )
}
