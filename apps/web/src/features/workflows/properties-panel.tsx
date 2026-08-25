import { Input } from '@/components/ui/input'
import { KIND_META } from './node-types'
import type { FlowEdge, FlowNode } from './canvas'

import type { EdgeKind } from '@aether/shared'

export interface PropertiesPanelProps {
  node: FlowNode | null
  edge: FlowEdge | null
  onPatchNode: (id: string, patch: { label?: string; config?: Record<string, string> }) => void
  onPatchEdge: (id: string, patch: { label?: string; kind?: EdgeKind }) => void
}

/** 属性面板：选中节点/边的配置（label + 类型化配置项） */
export function PropertiesPanel({ node, edge, onPatchNode, onPatchEdge }: PropertiesPanelProps) {
  if (!node && !edge) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center text-sm text-faint">
        <span className="text-2xl">🎯</span>
        选择画布中的节点或连线进行配置
      </div>
    )
  }

  if (edge) {
    return (
      <div className="flex flex-col gap-3">
        <h4 className="text-sm font-semibold text-foreground">连线属性</h4>
        <Input
          label="标签（展示于连线上）"
          value={typeof edge.label === 'string' ? edge.label : ''}
          onChange={(e) => onPatchEdge(edge.id, { label: e.target.value })}
        />
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-foreground">类型</span>
          <div className="flex gap-2">
            {(['default', 'conditionTrue', 'conditionFalse'] as EdgeKind[]).map((k) => (
              <button
                key={k}
                onClick={() => onPatchEdge(edge.id, { kind: k })}
                className={`focus-ring rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                  (edge.data?.kind ?? 'default') === k
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-line text-muted hover:border-line-strong'
                }`}
              >
                {k === 'default' ? '默认' : k === 'conditionTrue' ? '条件真' : '条件假'}
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!node) return null

  const meta = KIND_META[node.data.kind]
  const Icon = meta.icon
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <span
          className="flex h-8 w-8 items-center justify-center rounded-lg"
          style={{
            background: 'color-mix(in oklch, ' + meta.color + ' 16%, transparent)',
            color: meta.color,
          }}
        >
          <Icon size={15} />
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground">{meta.label}</p>
          <p className="text-[11px] text-faint">{meta.description}</p>
        </div>
      </div>

      <Input
        label="节点名称"
        value={node.data.label}
        onChange={(e) => onPatchNode(node.id, { label: e.target.value })}
      />

      <div className="flex flex-col gap-3">
        <span className="text-sm font-medium text-foreground">参数</span>
        {meta.configFields.length === 0 && <p className="text-xs text-faint">该节点无参数</p>}
        {meta.configFields.map((f) => {
          const value = node.data.config[f.key] ?? ''
          return f.options ? (
            <div key={f.key} className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-foreground">{f.label}</span>
              <div className="flex flex-wrap gap-1.5">
                {f.options.map((o) => (
                  <button
                    key={o}
                    onClick={() =>
                      onPatchNode(node.id, { config: { ...node.data.config, [f.key]: o } })
                    }
                    className={`focus-ring rounded-full border px-3 py-1 text-xs transition-colors ${
                      value === o
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-line text-muted hover:border-line-strong'
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <Input
              key={f.key}
              label={f.label}
              placeholder={f.placeholder}
              value={value}
              onChange={(e) =>
                onPatchNode(node.id, { config: { ...node.data.config, [f.key]: e.target.value } })
              }
            />
          )
        })}
      </div>
    </div>
  )
}
