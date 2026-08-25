import { expect, test } from '@playwright/test'

// 端到端冒烟：登录 → 看板（KPI 计数动画）→ 主题切换 → 退出
test('登录并完成核心流程', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: /AetherDeck/ })).toBeVisible()

  // 直接填入演示账号
  await page.getByLabel('邮箱').fill('admin@aether.local')
  await page.getByLabel('密码').fill('admin123')
  await page.getByRole('button', { name: /登 录|登录/ }).click()

  // 登录后进入 Dashboard
  await expect(page).toHaveURL(/\/dashboard/)
  await expect(page.getByText('请求吞吐量').first()).toBeVisible()

  // KPI 计数动画最终收敛到真实数值
  const kpi = page.getByTestId('kpi-value-throughput')
  await expect(kpi).toHaveText('13,804')
  // 切换暗黑模式
  await page.getByTestId('theme-toggle').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByTestId('theme-toggle').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('AI 数据探索：自然语言查询返回结果表', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('邮箱').fill('analyst@aether.local')
  await page.getByLabel('密码').fill('analyst123')
  await page.getByRole('button', { name: /登录/ }).click()

  // 等待登录完成后再跳转，避免路由守卫在校验期间把未登录状态弹回 /login
  await expect(page).toHaveURL(/\/dashboard/)

  await page.goto('/ai-explorer')
  const prompt = page.getByPlaceholder(/例如：过去 7 天/)
  await prompt.fill('过去 7 天请求吞吐量的每日趋势')
  await page.getByRole('button', { name: /生成/ }).click()

  // 骨架屏后出现结果
  await expect(page.getByTestId('ai-result')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('SELECT').first()).toBeVisible()
})
