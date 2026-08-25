import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** 合并 Tailwind 类（shadcn/ui 风格 cn 工具） */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
