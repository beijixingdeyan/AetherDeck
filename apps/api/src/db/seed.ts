/**
 * 演示数据种子（seed）。
 *
 * ⚠️ 安全说明：账号密码仅用于本地演示（常见于 eladmin / Soybean Admin 等演示仓库）。
 * 生产环境必须接入真实身份源并移除本文件中的静态凭据。
 */
import type {
  Alert,
  KpiDefinition,
  SeriesPoint,
  SystemHealth,
  User,
  Workflow,
  WorkflowRun,
} from '@aether/shared'
import { chance, createRandom, intBetween, pick, seriesFor } from '../lib/random.js'

export interface SeedData {
  users: User[]
  kpis: KpiDefinition[]
  series: Record<string, SeriesPoint[]>
  systems: SystemHealth[]
  alerts: Alert[]
  workflows: Workflow[]
  /** 演示账号密码表（仅演示用） */
  demoPasswords: Record<string, string>
}

function daysAgo(days: number, hour = 0): string {
  return new Date(Date.now() - days * 86_400_000 - hour * 3_600_000).toISOString()
}

function buildUsers(rng: () => number): { users: User[]; demoPasswords: Record<string, string> } {
  const base: Array<[string, string, string, 'admin' | 'operator' | 'analyst' | 'viewer', string]> =
    [
      ['u_admin', '林致远', 'admin@aether.local', 'admin', 'SRE 值班'],
      ['u_ops1', '苏晚晴', 'operator@aether.local', 'operator', 'SRE 值班'],
      ['u_ops2', '陈慕远', 'chen.muyuan@aether.local', 'operator', '核心平台'],
      ['u_an1', '沈知夏', 'analyst@aether.local', 'analyst', '数据智能'],
      ['u_an2', '顾言坤', 'gu.yankun@aether.local', 'analyst', '数据智能'],
      ['u_an3', '许诺', 'xu.nuo@aether.local', 'analyst', '风控合规'],
      ['u_viewer', '周明澈', 'viewer@aether.local', 'viewer', '核心平台'],
    ]
  const users: User[] = base.map(([id, name, email, role, team], i) => ({
    id,
    name,
    email,
    role,
    team,
    // index 5（许诺）模拟被禁用账号，其余可用
    status: i === 5 ? 'disabled' : 'active',
    lastActiveAt: daysAgo(intBetween(rng, 0, 3), intBetween(rng, 0, 20)),
    createdAt: daysAgo(intBetween(rng, 90, 420)),
  }))

  // 演示账号密码（提示词约定：README 中明示，仅供本地演示）
  const demoPasswords: Record<string, string> = {
    'admin@aether.local': 'admin123',
    'operator@aether.local': 'ops123456',
    'analyst@aether.local': 'analyst123',
    'viewer@aether.local': 'view1234',
  }
  return { users, demoPasswords }
}

function buildKpisAndSeries(): {
  kpis: KpiDefinition[]
  series: Record<string, SeriesPoint[]>
} {
  const SERIES_POINTS = 14 * 24 // 14 天按小时
  const series = {
    throughput: seriesFor(11, SERIES_POINTS, 60, 12_400, 2_600, 6),
    errorRate: seriesFor(23, SERIES_POINTS, 60, 0.42, 0.31, -0.002),
    latency: seriesFor(37, SERIES_POINTS, 60, 186, 54, 0.4),
    activeUsers: seriesFor(59, SERIES_POINTS, 60, 3_200, 900, 4),
  }
  const spark = (key: keyof typeof series, n = 12): number[] =>
    series[key].slice(-n).map((p) => p.value)
  const kpis: KpiDefinition[] = [
    {
      id: 'throughput',
      title: '请求吞吐量',
      value: 13_804,
      unit: 'req/s',
      delta: 0.124,
      trend: 'up',
      spark: spark('throughput'),
      color: '#63c7ff',
    },
    {
      id: 'errorRate',
      title: '错误率',
      value: 0.34,
      unit: '%',
      delta: -0.18,
      trend: 'down',
      spark: spark('errorRate'),
      color: '#34d399',
    },
    {
      id: 'latency',
      title: 'P95 延迟',
      value: 214,
      unit: 'ms',
      delta: 0.041,
      trend: 'down',
      spark: spark('latency'),
      color: '#a78bfa',
    },
    {
      id: 'activeUsers',
      title: '在线用户',
      value: 4_286,
      unit: '',
      delta: 0.086,
      trend: 'up',
      spark: spark('activeUsers'),
      color: '#fbbf24',
    },
  ]
  return { kpis, series }
}

function buildSystems(rng: () => number): SystemHealth[] {
  const names = [
    'api-gateway',
    'order-service',
    'payment-gw',
    'message-queue',
    'data-lake',
    'auth-service',
  ] as const
  const statuses: SystemHealth['status'][] = [
    'healthy',
    'healthy',
    'degraded',
    'healthy',
    'healthy',
    'healthy',
  ]
  return names.map((name, i) => {
    const p95 = intBetween(rng, 24, 318)
    return {
      id: `sys_${name}`,
      name,
      status: statuses[i] ?? 'healthy',
      latencyMs: p95,
      errorRate: Math.round((chanceErr(rng) ? 0.6 + rng() * 2.4 : rng() * 0.12) * 100) / 100,
      uptime: 99.9 + rng() * 0.099,
    }
  })

  function chanceErr(r: () => number) {
    return r() > 0.8
  }
}

function buildAlerts(rng: () => number): Alert[] {
  const templates: Array<[string, string, Alert['severity'], string, string[]]> = [
    [
      'payment-gw 响应延迟超过 P95 阈值',
      '支付网关 P95 延迟 486ms，超过 400ms 阈值，可能影响交易成功率。',
      'high',
      'payment-gw',
      ['支付', '延迟'],
    ],
    [
      'order-service 部署后错误率上升',
      'v2.14.3 灰度发布后 5 分钟错误率 1.8%，触发自动回滚策略评估。',
      'critical',
      'order-service',
      ['部署', '错误率'],
    ],
    [
      'message-queue 积压超过 100k',
      'kafka 集群 partition 积压 128,420 条，消费 lag 持续增长。',
      'medium',
      'message-queue',
      ['积压'],
    ],
    [
      'data-lake 夜跑任务失败',
      'ETL 任务 dw_daily_load 在第 3 步失败，重试 2 次仍失败。',
      'medium',
      'data-lake',
      ['ETL'],
    ],
    [
      'auth-service 登录失败率升高',
      '5 分钟窗口内登录失败率 4.2%，疑似凭据爆破，已触发限流。',
      'high',
      'auth-service',
      ['安全'],
    ],
    [
      '证书即将过期',
      'api-gateway 的 TLS 证书将于 7 天后过期，请安排轮换。',
      'low',
      'api-gateway',
      ['证书'],
    ],
    [
      '磁盘使用率超过 85%',
      '数据节点 /var/lib 使用率 87%，预计 9 天后写满。',
      'medium',
      'data-lake',
      ['容量'],
    ],
    [
      '缓存命中率骤降',
      'redis 集群命中率从 94% 降至 61%，热点 key 失效导致回源激增。',
      'high',
      'api-gateway',
      ['缓存'],
    ],
  ]
  const statuses: Alert['status'][] = ['open', 'acknowledged', 'resolved', 'suppressed']
  const alerts: Alert[] = []
  const total = 48
  for (let i = 0; i < total; i++) {
    const [title, description, severity, source, tags] = pick(rng, templates)
    const created = daysAgo(intBetween(rng, 0, 6), intBetween(rng, 0, 23))
    alerts.push({
      id: `al_${String(i + 1).padStart(4, '0')}`,
      title,
      description,
      severity,
      status: i < 20 ? pick(rng, statuses) : 'resolved',
      source,
      owner: severity === 'low' ? undefined : pick(rng, ['苏晚晴', '陈慕远', '沈知夏', '顾言坤']),
      tags,
      createdAt: created,
      updatedAt: created,
    })
  }
  return alerts.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
}

function buildWorkflows(rng: () => number): Workflow[] {
  const tpl: Workflow[] = [
    {
      id: 'wf_paging',
      name: '告警升级与自动建单',
      description: '严重告警 → 值班通知 → 超时未确认自动升级并创建工单。',
      status: 'active',
      owner: '苏晚晴',
      updatedAt: daysAgo(1, 3),
      nodes: [
        {
          id: 'n1',
          kind: 'trigger',
          label: '收到严重告警',
          position: { x: 40, y: 40 },
          config: { severity: 'critical,high' },
        },
        {
          id: 'n2',
          kind: 'condition',
          label: '值班已确认？',
          position: { x: 300, y: 40 },
          config: { timeBudget: '15min' },
        },
        {
          id: 'n3',
          kind: 'action',
          label: '创建工单',
          position: { x: 560, y: 40 },
          config: { system: 'ticket' },
        },
        {
          id: 'n4',
          kind: 'notification',
          label: '企业微信通知',
          position: { x: 300, y: 220 },
          config: { channel: 'wecom' },
        },
        {
          id: 'n5',
          kind: 'delay',
          label: '等待 30 分钟',
          position: { x: 560, y: 220 },
          config: { duration: '1800' },
        },
        {
          id: 'n6',
          kind: 'action',
          label: '升级至 SRE 组长',
          position: { x: 820, y: 220 },
          config: { escalations: '2' },
        },
      ],
      edges: [
        { id: 'e1', source: 'n1', target: 'n2', kind: 'default' },
        { id: 'e2', source: 'n2', target: 'n3', kind: 'conditionTrue', label: '已确认' },
        { id: 'e3', source: 'n2', target: 'n4', kind: 'conditionFalse', label: '未确认' },
        { id: 'e4', source: 'n4', target: 'n5', kind: 'default' },
        { id: 'e5', source: 'n5', target: 'n6', kind: 'default' },
      ],
      runs: seedRuns('wf_paging', '告警升级与自动建单', rng),
    },
    {
      id: 'wf_anomaly',
      name: '指标异常自动标注',
      description: '检测到指标异常后生成报表并@数据组。',
      status: 'active',
      owner: '沈知夏',
      updatedAt: daysAgo(2, 14),
      nodes: [
        {
          id: 'n1',
          kind: 'trigger',
          label: '指标异常事件',
          position: { x: 40, y: 40 },
          config: { metric: '*' },
        },
        {
          id: 'n2',
          kind: 'condition',
          label: '置信度 > 0.85？',
          position: { x: 300, y: 40 },
          config: { threshold: '0.85' },
        },
        {
          id: 'n3',
          kind: 'action',
          label: '生成异常标注',
          position: { x: 560, y: 40 },
          config: {},
        },
        {
          id: 'n4',
          kind: 'notification',
          label: '邮件通知数据组',
          position: { x: 300, y: 220 },
          config: { channel: 'mail' },
        },
      ],
      edges: [
        { id: 'e1', source: 'n1', target: 'n2', kind: 'default' },
        { id: 'e2', source: 'n2', target: 'n3', kind: 'conditionTrue' },
        { id: 'e3', source: 'n2', target: 'n4', kind: 'conditionFalse' },
      ],
      runs: seedRuns('wf_anomaly', '指标异常自动标注', rng),
    },
    {
      id: 'wf_report',
      name: '每日运营摘要',
      description: '每天 09:00 自动汇总昨日运营指标并推送摘要。',
      status: 'draft',
      owner: '许诺',
      updatedAt: daysAgo(5, 9),
      nodes: [
        {
          id: 'n1',
          kind: 'trigger',
          label: '每日 09:00',
          position: { x: 40, y: 40 },
          config: { cron: '0 9 * * *' },
        },
        {
          id: 'n2',
          kind: 'action',
          label: '汇总昨日指标',
          position: { x: 300, y: 40 },
          config: { dataset: 'daily' },
        },
        {
          id: 'n3',
          kind: 'notification',
          label: '推送钉钉摘要',
          position: { x: 560, y: 40 },
          config: { channel: 'dingtalk' },
        },
      ],
      edges: [
        { id: 'e1', source: 'n1', target: 'n2', kind: 'default' },
        { id: 'e2', source: 'n2', target: 'n3', kind: 'default' },
      ],
      runs: [],
    },
  ]
  return tpl

  function seedRuns(id: string, _name: string, r: () => number): WorkflowRun[] {
    const runs: WorkflowRun[] = []
    for (let i = 0; i < 6; i++) {
      const ok = chance(r, 0.75)
      const start = Date.now() - intBetween(r, 1, 120) * 3_600_000
      runs.push({
        id: `${id}_run${i}`,
        workflowId: id,
        status: ok ? 'success' : 'failed',
        startedAt: new Date(start).toISOString(),
        finishedAt: new Date(start + intBetween(r, 4, 30) * 1_000).toISOString(),
        currentNode: ok ? undefined : 'n2',
        trace: ok
          ? { n1: 'ok', n2: 'ok', n3: 'ok', n4: 'ok' }
          : { n1: 'ok', n2: 'failed', n3: 'pending', n4: 'pending' },
      })
    }
    return runs
  }
}

export function createSeed(): SeedData {
  const rng = createRandom(0xae7edec)
  const { users, demoPasswords } = buildUsers(rng)
  const { kpis, series } = buildKpisAndSeries()
  return {
    users,
    kpis,
    series,
    systems: buildSystems(rng),
    alerts: buildAlerts(rng),
    workflows: buildWorkflows(rng),
    demoPasswords,
  }
}
