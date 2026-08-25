import { defineWorkspace } from 'vitest/config'

// 定义多项目（monorepo 各包）的测试工作区。
export default defineWorkspace(['apps/api', 'apps/web', 'packages/shared'])
