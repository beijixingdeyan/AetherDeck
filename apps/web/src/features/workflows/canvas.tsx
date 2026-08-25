import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
} from '@xyflow/react'
import type { Connection, Edge, EdgeChange, NodeChange } from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { WorkflowNodeView } from './node-types'
import type { WorkflowFlowNode } from './node-types'

import type { EdgeKind, WorkflowEdge, WorkflowNode } from '@aether/shared'

export type FlowNode = WorkflowFlowNode
export type FlowEdge = Edge<{ kind: EdgeKind; label?: string } & Record<string, unknown>>

const nodeTypes = { workflow: WorkflowNodeView }

const edgeStyleByKind: Record<
  EdgeKind,
  { stroke: string; strokeWidth?: number; strokeDasharray?: string }
> = {
  default: { stroke: 'var(--border-strong)' },
  conditionTrue: { stroke: 'var(--success)', strokeWidth: 1.6 },
  conditionFalse: { stroke: 'var(--danger)', strokeWidth: 1.6 },
}

export function toFlowNodes(items: WorkflowNode[]): FlowNode[] {
  return items.map((n) => ({
    id: n.id,
    type: 'workflow',
    position: n.position,
    data: { kind: n.kind, label: n.label, config: n.config, status: 'pending' },
  }))
}

export function toFlowEdges(items: WorkflowEdge[]): FlowEdge[] {
  return items.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label,
    data: { kind: e.kind },
    style: edgeStyleByKind[e.kind],
  }))
}

export function toContractNodes(nodes: FlowNode[]): WorkflowNode[] {
  return nodes.map((n) => ({
    id: n.id,
    kind: n.data.kind,
    label: n.data.label,
    position: n.position,
    config: n.data.config ?? {},
  }))
}

export function toContractEdges(edges: FlowEdge[]): WorkflowEdge[] {
  return edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    kind: e.data?.kind ?? 'default',
    label: typeof e.label === 'string' ? e.label : undefined,
  }))
}

/** 受控工作流画布（哨位设计：状态在父层，拖拽/连线回调回流变更） */
export function WorkflowCanvas({
  nodes,
  edges,
  trace,
  readonly,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onNodeClick,
  onEdgeClick,
  onPaneClick,
}: {
  nodes: FlowNode[]
  edges: FlowEdge[]
  trace?: Record<string, 'pending' | 'running' | 'ok' | 'failed'>
  readonly?: boolean
  onNodesChange: (changes: NodeChange<FlowNode>[]) => void
  onEdgesChange: (changes: EdgeChange<FlowEdge>[]) => void
  onConnect: (conn: Connection) => void
  onNodeClick?: (event: React.MouseEvent, node: FlowNode) => void
  onEdgeClick?: (event: React.MouseEvent, edge: FlowEdge) => void
  onPaneClick?: (event: React.MouseEvent) => void
}) {
  const nodesWithTrace = trace
    ? nodes.map((n) => (trace[n.id] ? { ...n, data: { ...n.data, status: trace[n.id] } } : n))
    : nodes

  return (
    <div className="h-full w-full" style={{ touchAction: 'none' }}>
      <ReactFlow
        nodes={nodesWithTrace}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        nodesDraggable={!readonly}
        nodesConnectable={!readonly}
        elementsSelectable
        fitView
        fitViewOptions={{ padding: 0.25 }}
        minZoom={0.4}
        maxZoom={1.6}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.4} color="var(--border)" />
        <Controls showInteractive={false} />
        <MiniMap pannable zoomable maskColor="color-mix(in oklch, var(--bg) 72%, transparent)" />
      </ReactFlow>
    </div>
  )
}

export { addEdge, applyEdgeChanges, applyNodeChanges }
export type { Connection, EdgeChange, NodeChange }
