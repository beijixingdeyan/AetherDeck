import { useCallback, useEffect, useMemo, useState } from 'react'
import { addEdge, applyEdgeChanges, applyNodeChanges } from '@xyflow/react'
import type { Connection, EdgeChange, NodeChange } from '@xyflow/react'
import { Play, Plus, Save } from 'lucide-react'
import { PageMotion } from '@/components/layout/app-shell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { Tabs } from '@/components/ui/tabs'
import {
  WorkflowCanvas,
  toContractEdges,
  toContractNodes,
  toFlowEdges,
  toFlowNodes,
} from '@/features/workflows/canvas'
import type { FlowEdge, FlowNode } from '@/features/workflows/canvas'
import { NodePalette } from '@/features/workflows/node-palette'
import { PropertiesPanel } from '@/features/workflows/properties-panel'
import { RunHistory } from '@/features/workflows/run-history'
import { KIND_META } from '@/features/workflows/node-types'
import { useRunWorkflow, useSaveWorkflow, useWorkflows } from '@/lib/queries'
import { toast } from '@/stores/toast'

import type { NodeKind, Workflow, WorkflowRun } from '@aether/shared'

const WORKFLOW_STATUS_TONE: Record<Workflow['status'], 'success' | 'warning' | 'neutral' | 'info'> =
  {
    active: 'success',
    paused: 'warning',
    draft: 'neutral',
    archived: 'info',
  }

export function WorkflowsPage() {
  const { data: workflows, isLoading } = useWorkflows()
  const [selectedId, setSelectedId] = useState<string | undefined>()
  const wf = workflows?.find((w) => w.id === selectedId) ?? workflows?.[0]

  const [nodes, setNodes] = useState<FlowNode[]>([])
  const [edges, setEdges] = useState<FlowEdge[]>([])
  const [trace, setTrace] = useState<
    Record<string, 'pending' | 'running' | 'ok' | 'failed'> | undefined
  >()
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)
  const [panelTab, setPanelTab] = useState('config')

  // 切换工作流时重置画布
  useEffect(() => {
    if (!wf) return
    setNodes(toFlowNodes(wf.nodes))
    setEdges(toFlowEdges(wf.edges))
    setTrace(undefined)
    setSelectedNodeId(null)
    setSelectedEdgeId(null)
    setDirty(false)
  }, [wf?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  )
  const selectedEdge = useMemo(
    () => edges.find((e) => e.id === selectedEdgeId) ?? null,
    [edges, selectedEdgeId],
  )

  const saveMutation = useSaveWorkflow()
  const runMutation = useRunWorkflow()

  const contractNodes = () => toContractNodes(nodes)
  const contractEdges = () => toContractEdges(edges)

  const handleSave = () => {
    if (!wf) return
    saveMutation.mutate(
      {
        id: wf.id,
        payload: {
          name: wf.name,
          description: wf.description,
          status: wf.status,
          nodes: contractNodes(),
          edges: contractEdges(),
        },
      },
      {
        onSuccess: () => {
          setDirty(false)
          toast.success('工作流已保存', wf.name)
        },
        onError: (e) => toast.error('保存失败', e.message),
      },
    )
  }

  const handleRun = () => {
    if (!wf) return
    runMutation.mutate(wf.id, {
      onSuccess: (run) => {
        setTrace(run.trace)
        setPanelTab('runs')
        toast.info(
          '执行完成',
          run.status === 'success' ? '流程执行成功' : '流程执行失败（可查看轨迹）',
        )
      },
      onError: (e) => toast.error('执行失败', e.message),
    })
  }

  const handleCreate = () => {
    if (!wf) return
    const template: Workflow = {
      ...wf,
      id: `wf_new_${Date.now().toString(36)}`,
      name: '未命名流程',
      description: '新建的可视化流程',
      status: 'draft',
      nodes: [
        { id: 'n1', kind: 'trigger', label: '新触发器', position: { x: 60, y: 60 }, config: {} },
      ],
      edges: [],
      runs: [],
      updatedAt: new Date().toISOString(),
    }
    saveMutation.mutate(
      { payload: template },
      {
        onSuccess: () => {
          toast.success('已创建草稿')
        },
      },
    )
  }

  const handleAddNode = (kind: NodeKind) => {
    const id = `n_${Date.now().toString(36)}`
    const base = nodes.length * 36
    setNodes((ns) => [
      ...ns,
      {
        id,
        type: 'workflow',
        position: { x: 120 + (base % 220), y: 80 + Math.floor(base / 220) * 90 },
        data: { kind, label: KIND_META[kind].label, config: {} },
      },
    ])
    setSelectedNodeId(id)
    setSelectedEdgeId(null)
    setDirty(true)
  }

  const handlePatchNode = useCallback(
    (id: string, patch: { label?: string; config?: Record<string, string> }) => {
      setNodes((ns) =>
        ns.map((n) =>
          n.id === id
            ? {
                ...n,
                data: {
                  ...n.data,
                  label: patch.label ?? n.data.label,
                  config: patch.config ?? n.data.config ?? {},
                },
              }
            : n,
        ),
      )
      setDirty(true)
    },
    [],
  )

  const handlePatchEdge = useCallback(
    (
      id: string,
      patch: { label?: string; kind?: 'default' | 'conditionTrue' | 'conditionFalse' },
    ) => {
      setEdges((es) =>
        es.map((e) =>
          e.id === id
            ? {
                ...e,
                label: patch.label ?? e.label,
                data: { ...e.data, kind: patch.kind ?? e.data?.kind ?? 'default' },
              }
            : e,
        ),
      )
      setDirty(true)
    },
    [],
  )

  const onNodesChange = useCallback((changes: NodeChange<FlowNode>[]) => {
    setNodes((nds) => applyNodeChanges(changes, nds))
    setDirty(true)
  }, [])

  const onEdgesChange = useCallback((changes: EdgeChange<FlowEdge>[]) => {
    setEdges((eds) => applyEdgeChanges(changes, eds))
    setDirty(true)
  }, [])

  const onConnect = useCallback((conn: Connection) => {
    setEdges((eds) =>
      addEdge(
        { ...conn, data: { kind: 'default' }, style: { stroke: 'var(--border-strong)' } },
        eds,
      ),
    )
    setDirty(true)
  }, [])

  if (isLoading || !wf) {
    return (
      <PageMotion>
        <div className="grid h-[560px] grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="skeleton xl:col-span-2" />
          <div className="skeleton" />
        </div>
      </PageMotion>
    )
  }

  return (
    <PageMotion>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="min-w-52 flex-1">
          <h1 className="text-2xl font-bold text-foreground">
            <span className="text-gradient">可视化流程编排</span>
          </h1>
          <p className="mt-1 text-sm text-muted">拖拽节点、连接条件分支、实时执行并查看轨迹</p>
        </div>

        <Select
          className="w-56"
          aria-label="选择工作流"
          value={wf.id}
          onChange={(e) => {
            setSelectedId(e.target.value)
            setTrace(undefined)
          }}
          options={workflows?.map((w) => ({ value: w.id, label: w.name })) ?? []}
        />
        <Badge tone={WORKFLOW_STATUS_TONE[wf.status]} dot>
          {wf.status === 'active'
            ? '运行中'
            : wf.status === 'paused'
              ? '已暂停'
              : wf.status === 'archived'
                ? '已归档'
                : '草稿'}
        </Badge>
        {dirty && (
          <span className="rounded-full bg-warning-soft px-2.5 py-1 text-xs text-warning">
            有未保存修改
          </span>
        )}
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" onClick={handleCreate}>
            <Plus size={15} />
            新建
          </Button>
          <Button variant="outline" onClick={handleSave} disabled={saveMutation.isPending}>
            <Save size={15} />
            保存
          </Button>
          <Button onClick={handleRun} disabled={runMutation.isPending}>
            <Play size={15} />
            {runMutation.isPending ? '执行中…' : '执行'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[230px_1fr_320px]">
        <Card className="p-4 xl:h-[600px]">
          <NodePalette onAdd={handleAddNode} />
        </Card>

        <Card className="overflow-hidden xl:h-[600px]">
          <WorkflowCanvas
            nodes={nodes}
            edges={edges}
            trace={trace}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_, n) => {
              setSelectedNodeId(n.id)
              setSelectedEdgeId(null)
              setPanelTab('config')
            }}
            onEdgeClick={(_, e) => {
              setSelectedEdgeId(e.id)
              setSelectedNodeId(null)
              setPanelTab('config')
            }}
            onPaneClick={() => {
              setSelectedNodeId(null)
              setSelectedEdgeId(null)
            }}
          />
        </Card>

        <Card className="p-4 xl:h-[600px] xl:overflow-y-auto xl:scrollbar-thin">
          <Tabs
            value={panelTab}
            onValueChange={setPanelTab}
            items={[
              { id: 'config', label: '节点配置' },
              { id: 'runs', label: '执行历史', badge: wf.runs.length },
            ]}
          >
            {panelTab === 'config' ? (
              <PropertiesPanel
                node={selectedNode}
                edge={selectedEdge}
                onPatchNode={handlePatchNode}
                onPatchEdge={handlePatchEdge}
              />
            ) : (
              <RunHistory
                runs={wf.runs ?? []}
                activeRunId={undefined}
                onSelect={(r: WorkflowRun) => setTrace(r.trace)}
              />
            )}
          </Tabs>
        </Card>
      </div>
    </PageMotion>
  )
}
