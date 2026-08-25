/**
 * 服务端环境配置。
 * 全部配置项均有安全默认值；真实环境凭据只能通过环境变量注入，
 * 且 .env 文件被 .gitignore 排除（参见 .env.example）。
 */
export interface ApiConfig {
  host: string
  port: number
  /** token 签名密钥 —— 生产环境必须通过 AUTH_SECRET 注入 */
  authSecret: string
  /** 演示用实时数据流开关 */
  demoStream: boolean
  /** 可选：OpenAI 兼容的外部大模型端点（留空则使用内置本地推理引擎） */
  aiProviderUrl: string
  aiProviderApiKey: string
  aiProviderModel: string
  /** 演示登录账号的密码轮换天数 */
  tokenTtlSeconds: number
}

function env(name: string): string | undefined {
  return process.env[name]
}

export function loadConfig(overrides: Partial<ApiConfig> = {}): ApiConfig {
  const raw = {
    host: env('HOST') ?? '0.0.0.0',
    port: Number(env('PORT') ?? '8787'),
    authSecret: env('AUTH_SECRET') ?? 'aether-deck-dev-secret-change-me',
    demoStream: (env('DEMO_STREAM') ?? 'on') === 'on',
    aiProviderUrl: env('AI_PROVIDER_URL') ?? '',
    aiProviderApiKey: env('AI_PROVIDER_API_KEY') ?? '',
    aiProviderModel: env('AI_PROVIDER_MODEL') ?? 'gpt-4o-mini',
    tokenTtlSeconds: Number(env('TOKEN_TTL_SECONDS') ?? '86400'),
  }
  return { ...raw, ...overrides }
}

export const config = loadConfig()
