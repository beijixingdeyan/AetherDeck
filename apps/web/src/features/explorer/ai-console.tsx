import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import { History, SendHorizonal, Sparkles } from 'lucide-react'
import { aiQuerySchema } from '@aether/shared'
import type { AiQueryInput } from '@aether/shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SkeletonText } from '@/components/ui/skeleton'
import { useAiQuery, useAiHistory } from '@/lib/queries'
import { toast } from '@/stores/toast'
import { ResultView } from '@/features/explorer/result-view'
import { ConfettiSpark } from '@/components/anim/confetti-spark'
import { timeAgo } from '@/lib/format'
import { cn } from '@/lib/cn'

import type { AiQueryResult } from '@aether/shared'

const DATASETS = [
  { id: '', label: '自动识别' },
  { id: 'throughput', label: '吞吐量' },
  { id: 'errorRate', label: '错误率' },
  { id: 'latency', label: '延迟' },
  { id: 'activeUsers', label: '在线用户' },
  { id: 'alerts', label: '告警' },
]

const SUGGESTIONS = [
  '过去 7 天请求吞吐量的每日趋势',
  '错误率最高的 5 个时段',
  '延迟指标最近一周有没有异常波动',
  '最近 30 天的告警按严重级别统计数量',
]

/** AI 数据控制台：自然语言 → 报表（AI 原生集成） */
export function AiConsole() {
  const form = useForm<AiQueryInput>({
    resolver: zodResolver(aiQuerySchema),
    defaultValues: { prompt: '', dataset: '' },
  })
  const query = useAiQuery()
  const history = useAiHistory(1)
  const dataset = form.watch('dataset')

  const onSubmit = (values: AiQueryInput) => {
    query.mutate(
      { prompt: values.prompt, dataset: values.dataset || undefined },
      {
        onError: (e) => toast.error('查询失败', e.message),
      },
    )
  }

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
      {/* 左：查询输入 */}
      <div className="flex flex-col gap-4 xl:col-span-2">
        <div className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles size={18} className="text-primary" />
            <h2 className="text-base font-semibold text-foreground">自然语言 · 数据查询</h2>
            <span className="ml-auto rounded-full bg-primary-soft px-2.5 py-0.5 text-xs text-primary">
              AI 原生
            </span>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              {DATASETS.map((d) => (
                <motion.button
                  key={d.id}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => form.setValue('dataset', d.id)}
                  className={cn(
                    'focus-ring rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                    dataset === d.id
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-line text-muted hover:border-line-strong hover:text-foreground',
                  )}
                >
                  {d.label}
                </motion.button>
              ))}
            </div>

            <Input
              {...form.register('prompt')}
              placeholder="例如：过去 7 天请求吞吐量的每日趋势"
              aria-label="查询意图"
              error={form.formState.errors.prompt?.message}
              hint="支持：趋势 / TOP N / 异常检测 / 告警分组统计 / 对比"
            />

            <Button type="submit" size="lg" disabled={query.isPending} full data-testid="ai-submit">
              {query.isPending ? (
                <>
                  <span className="skeleton h-4 w-16" />
                  正在推理…
                </>
              ) : (
                <>
                  <SendHorizonal size={15} />
                  生成查询
                </>
              )}
            </Button>
          </form>

          <div className="mt-4">
            <p className="mb-2 text-xs font-medium text-faint">试试这样说：</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    form.setValue('prompt', s)
                    onSubmit({ prompt: s, dataset: dataset || undefined })
                  }}
                  className="focus-ring rounded-lg border border-dashed border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-primary hover:text-primary"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 结果区：思维骨架屏 → 结果 */}
        {query.isPending && (
          <div className="card p-5" aria-busy>
            <div className="mb-3 flex items-center gap-2">
              <span className="status-dot pulse-dot" style={{ background: 'var(--primary)' }} />
              <span className="text-sm font-medium text-foreground">
                AI 正在解析意图并物化数据…
              </span>
            </div>
            <SkeletonText lines={4} />
          </div>
        )}

        {query.isError && (
          <div className="card border-danger/40 p-5 text-sm text-danger">
            查询失败：{query.error?.message}
          </div>
        )}

        <ConfettiSpark active={query.isSuccess} />

        {query.data && <ResultView result={query.data as AiQueryResult} />}
      </div>

      {/* 右：查询历史 */}
      <div className="flex flex-col gap-3">
        <div className="card p-5">
          <div className="mb-3 flex items-center gap-2">
            <History size={16} className="text-primary" />
            <h3 className="text-sm font-semibold text-foreground">我的查询历史</h3>
          </div>
          {history.isLoading ? (
            <SkeletonText lines={3} />
          ) : (
            <div className="flex flex-col gap-2">
              {history.data?.data.map((h) => (
                <button
                  key={h.id}
                  onClick={() => {
                    form.setValue('prompt', h.prompt)
                    query.mutate({ prompt: h.prompt })
                  }}
                  className="rounded-xl border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:border-primary/50"
                >
                  <p className="line-clamp-2 text-xs text-foreground">{h.prompt}</p>
                  <p className="mt-1 text-[11px] text-faint">
                    {timeAgo(h.executedAt)} · 置信度 {Math.round(h.confidence * 100)}%
                  </p>
                </button>
              ))}
              {history.data?.data.length === 0 && (
                <p className="py-6 text-center text-xs text-faint">
                  暂无历史，提交你的第一个查询吧
                </p>
              )}
            </div>
          )}
        </div>

        <div className="card bg-surface-2/60 p-4 text-xs leading-relaxed text-muted">
          <p className="mb-1 font-medium text-foreground">💡 工作机制</p>
          AetherDeck 将自然语言解析为结构化查询计划（数据集/聚合/分组/排序），生成 SQL
          并物化为真实聚合结果。默认使用内置本地推理引擎（零密钥可运行）；配置
          <code className="mx-1 rounded bg-surface-3 px-1">AI_PROVIDER_URL</code>
          后自动切换至外部大模型（OpenAI 兼容，JSON mode）。
        </div>
      </div>
    </div>
  )
}
