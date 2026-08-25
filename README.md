<div align="center">

# AetherDeck · AI 数据运营指挥中心

**AI-native OPS / BI · 可视化流程编排 · RBAC 动态权限 · OKLCh 主题系统**

React 19 + TypeScript 5 (strict) + Vite + Tailwind CSS v4 + Framer Motion + Recharts + React Flow

</div>

---

## 一屏看懂

AetherDeck 是一个面向「数据运营 / SRE / BI 分析」场景的一体化指挥台，把 AI 能力、实时运维可视化、流程自动化和细粒度权限放进同一套内聚的前端交互里。

| 模块                          | 说明                                               | 核心技术                         |
| ----------------------------- | -------------------------------------------------- | -------------------------------- |
| 🧭 指挥看板 `/dashboard`      | KPI 卡片计数动画、趋势图入场、实时告警流、服务健康 | Framer Motion + Recharts         |
| 🚨 实时告警中心 `/monitoring` | **5000+ 行虚拟滚动大表** + SSE 推送 + 行级处置     | 自研 VirtualList + `EventSource` |
| ✨ AI 数据探索 `/ai-explorer` | 自然语言 → SQL → 聚合结果 → 图表 + **3σ 异常检测** | 本地推理引擎（零密钥可跑）       |
| 🔀 流程编排 `/workflows`      | 拖拽式节点 / 条件分支 / 保存 / 执行轨迹            | React Flow v12                   |
| 👥 用户与权限 `/users`        | RBAC 角色矩阵 + 字段级可见性 + 动态菜单            | shared/rbac.ts 单一契约          |
| ⚙️ 设置与主题 `/settings`     | OKLCh 色相旋钮、毛玻璃强度、密度、减少动效         | CSS 变量实时切换                 |

---

## 快速开始

> 前置：Node.js ≥ 22、pnpm ≥ 9（本项目锁定 pnpm 11）。仓库内 `pnpm install` 首次执行后：
>
> 1. `pnpm --filter @aether/shared build` —— 先构建共享契约包（API 依赖其 `dist`）
> 2. `pnpm dev` —— 并行启动 API（8787）与 Web（5173，经 proxy 转发 `/api`）

```bash
pnpm install
pnpm --filter @aether/shared build
pnpm dev                     # 开发
pnpm build && pnpm --filter @aether/api start   # 生产预览
```

浏览器打开 http://127.0.0.1:5173 。首次启动会用**确定性种子**（`0xae7edec`）在内存中生成演示数据：7 位用户、4 组 KPI + 14 天逐小时序列、6 个服务、48 条告警、3 个示例工作流。

### 演示账号（仅演示，勿用于生产）

| 角色       | 邮箱                    | 密码         |
| ---------- | ----------------------- | ------------ |
| 系统管理员 | `admin@aether.local`    | `admin123`   |
| 运维值班   | `operator@aether.local` | `ops123456`  |
| 数据分析师 | `analyst@aether.local`  | `analyst123` |
| 只读访客   | `viewer@aether.local`   | `view1234`   |

> 安全提示：`admin123` 这类弱密码是**演示**用途。正式部署必须通过环境变量注入强密钥与密码（见「安全」一节），并接入真实身份源。

---

## 技术栈与设计取舍

### 为什么自建 UI 原子库而不是引入 shadcn/ui / Ant Design？

本项目在评估多种方案后，**刻意选择自建一套轻量原子组件**（`apps/web/src/components/ui/*`），原因：

1. **完整动效控制** —— Framer Motion 的按压缩放、卡片 Hover 上浮、四层阴影、骨架 shimmer、Toast 进度条、Tab 内容移位、面包屑滑动等微交互，需要每个组件对动画原语完全掌控；第三方库常把 `AnimatePresence` / `layout` 的用法固化。
2. **OKLCh 主题令牌贯通** —— 采用 Tailwind v4 的 CSS-first 配置，把色相/毛玻璃/密度做成 CSS 变量（`--hue`、`--glass-opacity`…），原子组件直接消费这些令牌，主题切换即时生效、全页面平滑过渡。自建组件无需适配第三方的 token 机制。
3. **组合式虚拟列表与工作流节点** —— 虚拟滚动表、React Flow 自定义节点等是本项目独特产物，集成在组件库内而非外部依赖。

> 权衡：自建组件在「无障碍细节 / 表单校验集成 / 图标库编排」上需要投入更多；本仓库已覆盖键盘焦点环（`.focus-ring`）、ARIA role、useId、RHF forwardRef 等关键点。

### 关键选型

- **React Router v7** 声明式路由 + 受保护布局守卫；`ProtectedLayout` 拦截未登录访问。
- **TanStack Query v5**（服务端状态）+ **Zustand**（客户端状态）：对应标题中的「数据提供者」与「UI 本地态」分层。
- **react-hook-form + Zod**：前后端**共享同一份输入校验 schema**（`packages/shared/src/schemas.ts`），OpenAPI 文档由 `@hono/zod-openapi` 自动派生。
- **Hono** 作为 API 运行时（轻量、TS 优先、`app.request()` 便于测试）。
- **AI 引擎双模式**：默认使用内置**本地推理引擎**（意图解析 + 聚合物化 + 3σ 异常检测，零密钥、零网络即可演示）；配置 `AI_PROVIDER_URL` 后自动切换 OpenAI 兼容的外部大模型（JSON mode，带 15s 自动超时与回退）。

---

## 架构总览

```
├─ apps/web          React SPA（vite）+ e2e（playwright）
├─ apps/api          Hono API（zod-openapi / SSE / RBAC 中间件）
├─ packages/shared   领域模型 + RBAC 契约 + Zod schema（单包复用）
└─ .github/workflows ci.yml（质量门禁 + 浏览器 e2e）
```

**RBAC 单一契约**：`packages/shared/src/rbac.ts` 定义 `Resource:Action` 权限点、角色权限、行级作用域（all/team/self）与字段级可见性白名单。API 侧在中间件中强制执行（`enforcePermission` → 403），前端据此做动态菜单过滤与按钮级 `useCan` 判定，**两端复用同一数据，杜绝「前端隐藏、后端裸奔」**。

**实时链路**：`/api/stream` 走 `EventSource`（token 经 query/header 携带），SSE 推送 `alert`（Toast 告警）、`run`（工作流轨迹）、`presence`（在线伪用户）。后端 `PubSub` + 演示事件定时器每 47s 制造一条新告警。

---

## 界面与动效标准（落实点）

- **玻璃拟态**：`.glass` / `.glass-strong`，`--glass-blur/--glass-opacity/--glass-border`，三级强度由 `data-glass` 驱动。
- **四层阴影**：`--shadow-1..4`，KPI 卡片 rest→hover 上浮并加深阴影。
- **微交互**：按钮按压缩放 + 点击高亮、弹簧开关（`Spring`）、侧边栏折叠时图标旋转 + 文字淡入淡出、Tab 内容淡入移位、面包屑滑动、Toast 滑入 + 进度条收缩 + 自动收起。
- **骨架屏 + shimmer**：`skeleton` 组件，加载态禁用裸 spinner（执行按钮除外）。
- **数据即动画**：`CountUp` 数字滚动、`Sparkline` SVG 描边入场、Recharts 图表从 0 增长、KPI 趋势箭头弹跳 + 语义色渐变。
- **可访问性 & 明暗**：深色/浅色平滑切换（`body`/组件均声明 color/background 过渡）；`prefers-reduced-motion` 与 `data-reduced-motion` 双重门控；OKLCh 色相可调且对比度满足 WCAG AA 语义色。

---

## 测试与质量门禁

```bash
pnpm lint          # eslint . --max-warnings 0
pnpm format        # prettier --write
pnpm typecheck     # shared + api + web
pnpm test          # vitest 全部项目（当前 31 用例）
pnpm build         # 全量构建
pnpm --filter @aether/web test:e2e   # Playwright（需先构建，CI 自动装 chromium）
```

CI（`.github/workflows/ci.yml`）串联：`lint → format:check → typecheck → test → build → e2e`。

---

## 设计溯源（受到以下优秀项目启发）

本项目的模式与交互在多个方向借鉴并吸收了下列开源项目的理念，特此说明：

| 项目                                                               | 借鉴点                                                                                                      |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| [vue-element-admin](https://github.com/PanJiaQi/vue-element-admin) | **动态权限路由 + 角色菜单**：用户登录后按角色生成可访问路由/菜单（本项目 `routesForRole` + 侧边栏动态过滤） |
| [NocoDB](https://github.com/nocodb/nocodb)                         | **「数据表即界面」与 AI 查询**：将领域资源当作数据网格/查询目标，AI 生成可执行查询                          |
| [eladmin](https://github.com/elunez/eladmin)                       | **前后端分离 + 运维监控一体化** 的工程形态与题目「后台管理系统」的完整闭环                                  |
| [Refine](https://github.com/refinedev/refine)                      | **数据提供者（Data Provider）与 TanStack Query 集成**：把后端资源抽象为统一 `useQuery/useMutation` 钩子     |
| [NocoBase](https://github.com/nocobase/nocobase)                   | **插件化 / 模块化架构** 与可视化流程编排的工作台心智                                                        |
| [Soybean Admin](https://github.com/soybeanjs/soybean-admin)        | **Mock 驱动演示 + 组件化动效**：无后端也可跑通完整演示数据                                                  |

> 本项目为独立实现，未复制上述项目的代码；仅借鉴架构与交互**理念**（动态路由、数据提供者、DB-as-UI、插件心智、mock 驱动）。

---

## 安全说明（面向 GitHub 公开仓库）

- **演示凭据**集中列于上文与 `seed.ts`，明确标注「仅演示」。生产必须更换。
- 密码仅以 HMAC 签名的**会话语柄**鉴权（`crypto.createHmac` + `timingSafeEqual`），不落库明文。
- `.env.example` 只提供**占位值**（如 `AUTH_SECRET=aether-deck-dev-secret-change-me`），真实密钥不入库；`.gitignore` 排除所有 `.env*`（保留 `.env.example`）、`*.pem/key/p12/pfx`、`secrets/`、`.dsh/`。
- pnpm 依赖缓存位于仓库内 `.pnpm-store/`（已 git-ignore），避免污染系统目录；Playwright 浏览器**仅由 CI 下载**，本地不缓存。
- API 默认绑定 `127.0.0.1`（`HOST` 可改）；生产部署请置于反向代理之后并启用 HTTPS。
- 演示数据全部为**确定性生成**（无真实用户/密钥）；AI 外部模式由显式环境变量开启，默认本地推理不发起任何外部请求。

---

## 许可证

MIT
