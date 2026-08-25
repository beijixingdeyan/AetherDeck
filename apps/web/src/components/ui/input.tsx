import { forwardRef } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  leading?: ReactNode
}

/** 输入框（配合 react-hook-form 的 forwardRef） */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, leading, className, id, ...rest },
  ref,
) {
  const inputId = id ?? rest.name
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-foreground">
          {label}
        </label>
      )}
      <div className="relative">
        {leading && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-faint">{leading}</span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'focus-ring h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-foreground',
            'placeholder:text-faint outline-none transition-all',
            'focus:border-primary focus:shadow-[0_0_0_3px_var(--primary-glass)]',
            leading && 'pl-9',
            error &&
              'border-danger focus:border-danger focus:shadow-[0_0_0_3px_var(--danger-soft)]',
          )}
          {...rest}
        />
      </div>
      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-faint">{hint}</p>
      ) : null}
    </div>
  )
})
