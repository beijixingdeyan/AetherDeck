/**
 * 主题系统 —— 应用 CSS 变量（OKLCh）到 document。
 * 切换时全页面颜色平滑过渡（body/组件均声明了 color/background 过渡）。
 */
import type { ThemePreference } from '@aether/shared'

export const DEFAULT_PREFERENCE: ThemePreference = {
  mode: 'system',
  hue: 205,
  accentHue: 160,
  density: 'comfortable',
  reducedMotion: false,
  glassIntensity: 'medium',
}

export interface PalettePreset {
  id: string
  label: string
  hue: number
  accentHue: number
  /** OKLCh 主色预览（用于色板渲染） */
  preview: string
}

/** 预设色板（主色/辅色） */
export const PALETTE_PRESETS: PalettePreset[] = [
  { id: 'ocean', label: '海洋蓝', hue: 205, accentHue: 160, preview: 'oklch(0.62 0.15 205)' },
  { id: 'violet', label: '星云紫', hue: 268, accentHue: 205, preview: 'oklch(0.6 0.17 268)' },
  { id: 'emerald', label: '翡翠绿', hue: 160, accentHue: 205, preview: 'oklch(0.66 0.14 160)' },
  { id: 'sunset', label: '落日橙', hue: 32, accentHue: 268, preview: 'oklch(0.7 0.15 32)' },
  { id: 'crimson', label: '绯红', hue: 12, accentHue: 32, preview: 'oklch(0.6 0.2 12)' },
  { id: 'sky', label: '天青', hue: 230, accentHue: 160, preview: 'oklch(0.62 0.12 230)' },
  { id: 'mint', label: '薄荷', hue: 172, accentHue: 32, preview: 'oklch(0.68 0.12 172)' },
  { id: 'rose', label: '玫瑰', hue: 330, accentHue: 205, preview: 'oklch(0.62 0.16 330)' },
  { id: 'graphite', label: '石墨', hue: 250, accentHue: 12, preview: 'oklch(0.55 0.05 250)' },
  { id: 'amber', label: '琥珀', hue: 75, accentHue: 205, preview: 'oklch(0.76 0.13 75)' },
]

/** 解析期望主题模式（system → 跟随系统） */
export function resolveMode(mode: ThemePreference['mode']): 'light' | 'dark' {
  if (mode === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return mode
}

/** 将偏好写入 document（theme / glass / density / reduced-motion / 色相） */
export function applyTheme(pref: ThemePreference): void {
  const root = document.documentElement
  root.dataset.theme = resolveMode(pref.mode)
  root.dataset.glass = pref.glassIntensity
  root.dataset.density = pref.density
  root.dataset.reducedMotion = String(pref.reducedMotion)
  root.style.setProperty('--hue', String(pref.hue))
  root.style.setProperty('--accent-hue', String(pref.accentHue))
}

/** 监听系统深色模式变化（system 偏好时自动跟随） */
export function watchSystemTheme(onChange: () => void): () => void {
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  const handler = () => onChange()
  mq.addEventListener('change', handler)
  return () => mq.removeEventListener('change', handler)
}
