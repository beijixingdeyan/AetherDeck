import { PageMotion } from '@/components/layout/app-shell'
import { AiConsole } from '@/features/explorer/ai-console'

export function ExplorerPage() {
  return (
    <PageMotion>
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-foreground">
          <span className="text-gradient">AI 数据探索</span>
        </h1>
        <p className="mt-1 text-sm text-muted">
          用自然语言提问，让系统生成 SQL、聚合结果与可视化，并自动执行异常检测
        </p>
      </div>
      <AiConsole />
    </PageMotion>
  )
}
