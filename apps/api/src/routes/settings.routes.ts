/**
 * 设置路由：主题偏好持久化（演示环境存于内存；生产可落库）。
 */
import { createRoute } from '@hono/zod-openapi'
import { themePreferenceSchema } from '@aether/shared'
import { getSession } from '../auth.js'

import type { ThemePreference } from '@aether/shared'
import type { App } from '../env.js'

export function registerSettingsRoutes(app: App, preferences: Map<string, ThemePreference>): void {
  app.openapi(
    createRoute({
      method: 'get',
      path: '/api/settings/theme',
      tags: ['settings'],
      summary: '获取当前用户主题偏好',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: '主题偏好',
          content: { 'application/json': { schema: themePreferenceSchema } },
        },
      },
    }),
    async (c) => {
      const s = getSession(c)
      const pref = preferences.get(s.email) ?? defaultPreference()
      return c.json(pref, 200)
    },
  )

  app.openapi(
    createRoute({
      method: 'put',
      path: '/api/settings/theme',
      tags: ['settings'],
      summary: '保存主题偏好',
      security: [{ bearerAuth: [] }],
      request: {
        body: {
          content: { 'application/json': { schema: themePreferenceSchema } },
          required: true,
        },
      },
      responses: {
        200: {
          description: '已保存',
          content: { 'application/json': { schema: themePreferenceSchema } },
        },
      },
    }),
    async (c) => {
      const body = c.req.valid('json')
      preferences.set(getSession(c).email, body)
      return c.json(body, 200)
    },
  )
}

function defaultPreference(): ThemePreference {
  return {
    mode: 'system',
    hue: 205,
    accentHue: 160,
    density: 'comfortable',
    reducedMotion: false,
    glassIntensity: 'medium',
  }
}
