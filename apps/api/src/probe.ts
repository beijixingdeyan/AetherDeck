import { OpenAPIHono, createRoute } from '@hono/zod-openapi'
import { workflowUpsertSchema } from '@aether/shared'

const app = new OpenAPIHono()

const route = createRoute({
  method: 'post',
  path: '/api/workflows',
  request: {
    body: { content: { 'application/json': { schema: workflowUpsertSchema } }, required: true },
  },
  responses: {
    200: { description: '', content: { 'application/json': { schema: workflowUpsertSchema } } },
  },
})

app.openapi(route, (c) => {
  const body = c.req.valid('json')
  return c.json(body, 200)
})

export default app
