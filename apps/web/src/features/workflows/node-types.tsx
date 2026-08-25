import { Bell, Bot, GitBranch, Timer, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Handle, Position } from '@xyflow/react'
import type { Node, NodeProps } from '@xyflow/react'

import type { NodeKind } from '@aether/shared'

/** 节点数据 */
export type WorkflowNodeData = {
  kind: NodeKind
  label: string
  config: Record<string, string>
  status?: 'pending' | 'running' | 'ok' | 'failed'
}

/** React Flow 自定义节点类型（data 需满足其内部约束） */
export type WorkflowFlowNode = Node<WorkflowNodeData & Record<string, unknown>, 'workflow'>

export interface KindMeta {
  label: string
  icon: LucideIcon
  color: string
  description: string
  configFields: Array<{
    key: string
    label: string
    placeholder?: string
    options?: string[]
  }>
}

export const KIND_META: Record<NodeKind, KindMeta> = {
  trigger: {
    label: '触发器',
    icon: Zap,
    color: 'var(--info)',
    description: '事件触发（告警/定时）',
    configFields: [
      { key: 'cron', label: 'Cron 表达式', placeholder: '0 9 * * *' },
      { key: 'severity', label: '监听告警级别', options: ['critical,high', 'critical', 'all'] },
    ],
  },
  condition: {
    label: '条件',
    icon: GitBranch,
    color: 'var(--warning)',
    description: '分支判断',
    configFields: [
      { key: 'threshold', label: '阈值' },
      { key: 'metric', label: '指标', placeholder: 'errorRate' },
    ],
  },
  action: {
    label: '动作',
    icon: Bot,
    color: 'var(--primary)',
    description: '执行自动化动作',
    configFields: [
      { key: 'system', label: '目标系统', placeholder: 'ticket' },
      { key: 'command', label: '命令', placeholder: 'create-ticket' },
    ],
  },
  notification: {
    label: '通知',
    icon: Bell,
    color: 'var(--success)',
    description: '渠道通知',
    configFields: [
      { key: 'channel', label: '渠道', options: ['wecom', 'mail', 'dingtalk'] },
      { key: 'content', label: '模板', placeholder: '告警已升级' },
    ],
  },
  delay: {
    label: '延时',
    icon: Timer,
    color: 'var(--danger)',
    description: '等待后继续',
    configFields: [{ key: 'duration', label: '时长(秒)', placeholder: '1800' }],
  },
}

const statusColor: Record<NonNullable<WorkflowNodeData['status']>, string> = {
  pending: 'var(--text-faint)',
  running: 'var(--info)',
  ok: 'var(--success)',
  failed: 'var(--danger)',
}

/** 自定义画布节点：毛玻璃卡片 + 类型图标 + 运行状态描边 */
export function WorkflowNodeView({ data, selected }: NodeProps<WorkflowFlowNode>) {
  const typedData = data as WorkflowNodeData
  const meta = KIND_META[typedData.kind] ?? KIND_META.action
  const Icon = meta.icon
  const status = typedData.status
  return (
    <div
      className={`glass w-44 rounded-xl border px-3 py-2.5 shadow-[var(--shadow-1)] transition-all ${
        selected ? 'border-primary shadow-[var(--shadow-3)]' : ''
      }`}
      style={status ? { borderColor: statusColor[status] } : undefined}
    >
      <Handle type="target" position={Position.Left} className="!bg-line-strong" />
      <div className="flex items-center gap-2">
        <span
          className="flex h-7 w-7 flex-none items-center justify-center rounded-lg"
          style={{
            background: 'color-mix(in oklch, ' + meta.color + ' 16%, transparent)',
            color: meta.color,
          }}
        >
          <Icon size={15} />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[13px] font-semibold text-foreground">{typedData.label}</p>
          <p className="truncate text-[10px] text-faint">{meta.label}</p>
        </div>
        {status && (
          <span
            className="status-dot pulse-dot flex-none"
            style={{ background: statusColor[status] }}
          />
        )}
      </div>
      {typedData.config && Object.keys(typedData.config).length > 0 && (
        <p className="mt-1.5 truncate font-mono text-[10px] text-faint">
          {Object.entries(typedData.config)
            .map(([k, v]) => `${k}=${v}`)
            .join(' · ')}
        </p>
      )}
      <Handle type="source" position={Position.Right} className="!bg-line-strong" />
    </div>
  )
}
