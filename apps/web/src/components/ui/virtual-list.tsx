import { useMemo, useRef, useState, useCallback } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface VirtualListProps<T> {
  items: T[]
  rowHeight: number
  /** 可视区高度 */
  height: number
  renderRow: (item: T, index: number) => ReactNode
  rowKey: (item: T, index: number) => string
  className?: string
  overscan?: number
}

/**
 * 固定行高虚拟滚动 —— 大数据表格性能方案（告警中心 5000+ 行）。
 * 只渲染可视窗口内行，滚动滚动条驱动 window 状态。
 */
export function VirtualList<T>({
  items,
  rowHeight,
  height,
  renderRow,
  rowKey,
  className,
  overscan = 8,
}: VirtualListProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)

  const onScroll = useCallback(() => {
    const el = containerRef.current
    if (el) setScrollTop(el.scrollTop)
  }, [])

  const { start, end, paddingTop, paddingBottom } = useMemo(() => {
    const total = items.length
    const startRaw = Math.floor(scrollTop / rowHeight)
    const start = Math.max(0, startRaw - overscan)
    const end = Math.min(total, Math.ceil((scrollTop + height) / rowHeight) + overscan)
    return {
      start,
      end,
      paddingTop: start * rowHeight,
      paddingBottom: (total - end) * rowHeight,
    }
  }, [scrollTop, rowHeight, height, items.length, overscan])

  const visible = items.slice(start, end)

  return (
    <div
      ref={containerRef}
      onScroll={onScroll}
      className={cn('overflow-y-auto scrollbar-thin', className)}
      style={{ height, position: 'relative' } as CSSProperties}
    >
      <div style={{ paddingTop, paddingBottom } as CSSProperties}>
        {visible.map((item, i) => (
          <div key={rowKey(item, start + i)} style={{ height: rowHeight } as CSSProperties}>
            {renderRow(item, start + i)}
          </div>
        ))}
      </div>
      {items.length === 0 && <div className="p-6 text-center text-sm text-faint">暂无数据</div>}
    </div>
  )
}
