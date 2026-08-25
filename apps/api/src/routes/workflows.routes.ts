/**
 * 可视化工作流路由：CRUD + 执行模拟（拖拽设计器受控数据契约）。
 * 设计：节点/边/运行轨迹的 JSON 契约在 packages/shared 中由 Zod 校验
 * （NocoBase 式「数据模型驱动 + 可执行编排」）。
 */
import { createRoute, z } from '@hono/zod-openapi'
import { HTTPException } from 'hono/http-exception'
import { workflowEdgeSchema, workflowNodeSchema, workflowUpsertSchema } from '@aether/shared'
import { getSession, enforcePermission } from '../auth.js'
import { newId } from '../env.js'

import type { Workflow, WorkflowRun } from '@aether/shared'
import type { App } from '../env.js'
import type { Store } from '../db/store.js'

const runSchema = z.object({
  id: z.string(),
  workflowId: z.string(),
  status: z.enum(['running', 'success', 'failed', 'cancelled']),
  startedAt: z.string(),
  finishedAt: z.string().optional(),
  currentNode: z.string().optional(),
  trace: z.record(z.string(), z.enum(['pending', 'running', 'ok', 'failed'])),
})

const workflowSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  status: z.enum(['draft', 'active', 'paused', 'archived']),
  nodes: z.array(workflowNodeSchema),
  edges: z.array(workflowEdgeSchema),
  owner: z.string(),
  updatedAt: z.string(),
  runs: z.array(runSchema),
})

export function registerWorkflowRoutes(app: App, store: Store): void {
  app.openapi(
    createRoute({
      method: 'get',
      path: '/api/workflows',
      tags: ['workflows'],
      summary: '工作流列表',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: '工作流列表',
          content: { 'application/json': { schema: z.array(workflowSchema) } },
        },
      },
    }),
    async (c) => {
      enforcePermission(c, 'workflows:read')
      return c.json(store.listWorkflows(), 200)
    },
  )

  app.openapi(
    createRoute({
      method: 'get',
      path: '/api/workflows/{id}',
      tags: ['workflows'],
      summary: '工作流详情',
      security: [{ bearerAuth: [] }],
      request: { params: z.object({ id: z.string() }) },
      responses: {
        200: { description: '工作流', content: { 'application/json': { schema: workflowSchema } } },
        404: { description: '不存在' },
      },
    }),
    async (c) => {
      enforcePermission(c, 'workflows:read')
      const { id } = c.req.valid('param')
      const wf = store.findWorkflow(id)
      if (!wf) throw new HTTPException(404, { message: '工作流不存在' })
      return c.json(wf, 200)
    },
  )

  app.openapi(
    createRoute({
      method: 'post',
      path: '/api/workflows',
      tags: ['workflows'],
      summary: '创建工作流',
      security: [{ bearerAuth: [] }],
      request: {
        body: { content: { 'application/json': { schema: workflowUpsertSchema } }, required: true },
      },
      responses: {
        201: {
          description: '创建成功',
          content: { 'application/json': { schema: workflowSchema } },
        },
      },
    }),
    async (c) => {
      enforcePermission(c, 'workflows:create')
      const body = c.req.valid('json')
      const session = getSession(c)
      const wf: Workflow = {
        id: newId('wf'),
        name: body.name,
        description: body.description ?? '',
        status: body.status,
        nodes: body.nodes,
        edges: body.edges,
        owner: session.name,
        updatedAt: new Date().toISOString(),
        runs: [],
      }
      store.upsertWorkflow(wf)
      return c.json(wf, 201)
    },
  )

  app.openapi(
    createRoute({
      method: 'put',
      path: '/api/workflows/{id}',
      tags: ['workflows'],
      summary: '更新工作流（拖拽画布保存）',
      security: [{ bearerAuth: [] }],
      request: {
        params: z.object({ id: z.string() }),
        body: { content: { 'application/json': { schema: workflowUpsertSchema } }, required: true },
      },
      responses: {
        200: {
          description: '更新成功',
          content: { 'application/json': { schema: workflowSchema } },
        },
        404: { description: '不存在' },
      },
    }),
    async (c) => {
      enforcePermission(c, 'workflows:update')
      const { id } = c.req.valid('param')
      const body = c.req.valid('json')
      const wf = store.findWorkflow(id)
      if (!wf) throw new HTTPException(404, { message: '工作流不存在' })
      const updated: Workflow = {
        ...wf,
        name: body.name,
        description: body.description ?? '',
        status: body.status,
        nodes: body.nodes,
        edges: body.edges,
        updatedAt: new Date().toISOString(),
      }
      store.upsertWorkflow(updated)
      return c.json(updated, 200)
    },
  )

  app.openapi(
    createRoute({
      method: 'post',
      path: '/api/workflows/{id}/run',
      tags: ['workflows'],
      summary: '执行工作流（模拟运行时，返回执行轨迹）',
      security: [{ bearerAuth: [] }],
      request: { params: z.object({ id: z.string() }) },
      responses: {
        200: { description: '执行结果', content: { 'application/json': { schema: runSchema } } },
        404: { description: '不存在' },
      },
    }),
    async (c) => {
      enforcePermission(c, 'workflows:execute')
      const { id } = c.req.valid('param')
      const wf = store.findWorkflow(id)
      if (!wf) throw new HTTPException(404, { message: '工作流不存在' })

      const trace: WorkflowRun['trace'] = {}
      for (const n of wf.nodes) trace[n.id] = 'pending'

      // 确定性模拟：条件节点走反侧路径概率 30%（模拟运行失败路径）
      const seedVal = Date.now() % 997
      const failAt = seedVal % 5 === 0 ? wf.nodes[1]?.id : undefined
      const runs: WorkflowRun['trace'] = {}
      for (const n of wf.nodes) {
        runs[n.id] = failAt === n.id ? 'failed' : 'ok'
      }

      const finished = new Date(Date.now() + 1800).toISOString()
      const run: WorkflowRun = {
        id: newId('run'),
        workflowId: id,
        status: failAt ? 'failed' : 'success',
        startedAt: new Date().toISOString(),
        finishedAt: finished,
        currentNode: failAt,
        trace: failAt ? { ...trace, [failAt]: 'failed' } : runs,
      }
      wf.runs = [run, ...(wf.runs ?? [])].slice(0, 20)
      store.upsertWorkflow(wf)
      return c.json(run, 200)
    },
  )

  app.openapi(
    createRoute({
      method: 'get',
      path: '/api/workflows/{id}/runs',
      tags: ['workflows'],
      summary: '工作流执行历史',
      security: [{ bearerAuth: [] }],
      request: { params: z.object({ id: z.string() }) },
      responses: {
        200: {
          description: '执行历史',
          content: { 'application/json': { schema: z.array(runSchema) } },
        },
        404: { description: '不存在' },
      },
    }),
    async (c) => {
      enforcePermission(c, 'workflows:read')
      const { id } = c.req.valid('param')
      const wf = store.findWorkflow(id)
      if (!wf) throw new HTTPException(404, { message: '工作流不存在' })
      return c.json(wf.runs ?? [], 200)
    },
  )
}
