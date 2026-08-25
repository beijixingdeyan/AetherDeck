/** 格式化工具 */
import type { AlertSeverity, AlertStatus } from '@aether/shared'

const nf = new Intl.NumberFormat('zh-CN')

export function fmtNumber(n: number): string {
  return nf.format(n)
}

export function fmtPct(n: number, digits = 1): string {
  return `${(n * 100).toFixed(digits)}%`
}

export function fmtDelta(n: number): string {
  const sign = n >= 0 ? '+' : ''
  return `${sign}${(n * 100).toFixed(1)}%`
}

/** 相对时间（中文） */
export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return '刚刚'
  if (mins < 60) return `${mins} 分钟前`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} 小时前`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days} 天前`
  return new Date(iso).toLocaleDateString('zh-CN')
}

export const SEVERITY_META: Record<AlertSeverity, { label: string; color: string; soft: string }> =
  {
    critical: { label: '严重', color: 'var(--danger)', soft: 'var(--danger-soft)' },
    high: { label: '高', color: 'var(--warning)', soft: 'var(--warning-soft)' },
    medium: { label: '中', color: 'var(--info)', soft: 'var(--info-soft)' },
    low: { label: '低', color: 'var(--text-faint)', soft: 'var(--surface-3)' },
  }

export const STATUS_META: Record<AlertStatus, { label: string; color: string }> = {
  open: { label: '待处理', color: 'var(--danger)' },
  acknowledged: { label: '已确认', color: 'var(--warning)' },
  resolved: { label: '已解决', color: 'var(--success)' },
  suppressed: { label: '已静默', color: 'var(--text-faint)' },
}

/** 初始头像哈希色 */
export function avatarHue(name: string): number {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360
  return h
}
