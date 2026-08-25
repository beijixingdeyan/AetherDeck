import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { SEVERITY_META, STATUS_META } from '@/lib/format'

import type { AlertSeverity, AlertStatus } from '@aether/shared'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children?: ReactNode
  /** 使用语义色 */
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  dot?: boolean
  blinking?: boolean
}

const tones: Record<NonNullable<BadgeProps['tone']>, string> = {
  primary: 'text-primary bg-primary-soft',
  success: 'text-success bg-success-soft',
  warning: 'text-warning bg-warning-soft',
  danger: 'text-danger bg-danger-soft',
  info: 'text-info bg-info-soft',
  neutral: 'text-muted bg-surface-3',
}

export function Badge({
  children,
  tone = 'neutral',
  dot,
  blinking,
  className,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        tones[tone],
        className,
      )}
      {...rest}
    >
      {dot && (
        <span
          className={cn('status-dot', blinking && 'pulse-dot')}
          style={{ background: 'currentColor' }}
        />
      )}
      {children}
    </span>
  )
}

/** 告警严重级别徽章 */
export function SeverityBadge({
  severity,
  className,
}: {
  severity: AlertSeverity
  className?: string
}) {
  const meta = SEVERITY_META[severity]
  return (
    <Badge
      tone={
        severity === 'critical' || severity === 'high'
          ? severity === 'critical'
            ? 'danger'
            : 'warning'
          : severity === 'medium'
            ? 'info'
            : 'neutral'
      }
      className={className}
    >
      <span className="status-dot" style={{ background: meta.color }} />
      {meta.label}
    </Badge>
  )
}

export function StatusBadge({ status }: { status: AlertStatus }) {
  const meta = STATUS_META[status]
  return (
    <Badge
      tone={
        status === 'open'
          ? 'danger'
          : status === 'acknowledged'
            ? 'warning'
            : status === 'resolved'
              ? 'success'
              : 'neutral'
      }
    >
      <span className="status-dot" style={{ background: meta.color }} />
      {meta.label}
    </Badge>
  )
}
