import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, ChevronsUpDown, ChevronUp, ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { staggerContainer, staggerItem } from '@/lib/motion'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'

import type { PageMeta } from '@aether/shared'

export interface Column<T> {
  key: string
  title: string
  sortable?: boolean
  render?: (row: T) => ReactNode
  align?: 'left' | 'right' | 'center'
  width?: string
}

export interface SortState {
  key: string
  order: 'asc' | 'desc'
}

export interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  loading?: boolean
  skeletonRows?: number
  sort?: SortState | null
  onSortChange?: (sort: SortState) => void
  meta?: PageMeta
  onPageChange?: (page: number) => void
  onRowClick?: (row: T) => void
  emptyTitle?: string
  emptyDescription?: string
  /** 命中行高亮（渐变背景） */
  highlightRows?: Set<string>
}

/** 数据表格：排序箭头动画 / 行 hover 渐变 / 行动画 / 空状态动画 / 分页 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  skeletonRows = 6,
  sort,
  onSortChange,
  meta,
  onPageChange,
  onRowClick,
  emptyTitle = '暂无数据',
  emptyDescription,
  highlightRows,
}: DataTableProps<T>) {
  const alignCls = (a?: 'left' | 'right' | 'center') =>
    a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : 'text-left'

  return (
    <div className="flex flex-col">
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              {columns.map((col) => {
                const active = sort?.key === col.key
                return (
                  <th
                    key={col.key}
                    className={cn(
                      'px-4 py-3 text-xs font-semibold tracking-wide text-muted whitespace-nowrap',
                      alignCls(col.align),
                    )}
                    style={{ width: col.width }}
                  >
                    {col.sortable ? (
                      <button
                        className="focus-ring inline-flex items-center gap-1 rounded hover:text-foreground"
                        onClick={() => {
                          if (!onSortChange) return
                          const next: SortState =
                            active && sort?.order === 'asc'
                              ? { key: col.key, order: 'desc' }
                              : { key: col.key, order: 'asc' }
                          onSortChange(next)
                        }}
                      >
                        {col.title}
                        {active ? (
                          sort?.order === 'asc' ? (
                            <ChevronUp size={14} className="text-primary" />
                          ) : (
                            <ChevronDown size={14} className="text-primary" />
                          )
                        ) : (
                          <ChevronsUpDown size={13} className="text-faint" />
                        )}
                      </button>
                    ) : (
                      col.title
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          {loading ? (
            <tbody>
              {Array.from({ length: skeletonRows }).map((_, i) => (
                <tr key={i} className="border-b border-line/60">
                  {columns.map((c) => (
                    <td key={c.key} className="px-4 py-3">
                      <Skeleton className="h-3.5 w-24" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ) : (
            <motion.tbody variants={staggerContainer(0.02, 0.04)} initial="hidden" animate="show">
              <AnimatePresence mode="popLayout">
                {rows.map((row) => (
                  <motion.tr
                    key={rowKey(row)}
                    variants={staggerItem}
                    layout
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      'row-hover border-b border-line/60 last:border-0',
                      onRowClick && 'cursor-pointer',
                      highlightRows?.has(rowKey(row)) &&
                        'bg-[linear-gradient(90deg,var(--warning-soft),transparent_60%)]',
                    )}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          'px-4 py-3 text-foreground whitespace-nowrap',
                          alignCls(col.align),
                        )}
                      >
                        {col.render
                          ? col.render(row)
                          : String((row as Record<string, unknown>)[col.key] ?? '')}
                      </td>
                    ))}
                  </motion.tr>
                ))}
              </AnimatePresence>
            </motion.tbody>
          )}
        </table>
      </div>

      {!loading && rows.length === 0 && (
        <EmptyState variant="search" title={emptyTitle} description={emptyDescription} />
      )}

      {meta && meta.totalPages > 1 && (
        <div className="mt-3 flex items-center justify-between px-1 text-sm text-muted">
          <span>
            共 {meta.total} 条 · 第 {meta.page}/{meta.totalPages} 页
          </span>
          <div className="flex gap-1">
            <button
              disabled={meta.page <= 1}
              onClick={() => onPageChange?.(meta.page - 1)}
              className="focus-ring rounded-md border border-line bg-surface p-1.5 disabled:opacity-40"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              disabled={meta.page >= meta.totalPages}
              onClick={() => onPageChange?.(meta.page + 1)}
              className="focus-ring rounded-md border border-line bg-surface p-1.5 disabled:opacity-40"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
