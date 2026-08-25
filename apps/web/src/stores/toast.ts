import { create } from 'zustand'

export type ToastKind = 'success' | 'error' | 'info' | 'warning'

export interface ToastItem {
  id: string
  kind: ToastKind
  title: string
  description?: string
  /** 自动消失毫秒（0 = 不消失） */
  duration: number
  /** 进度条剩余时间（由动画驱动，仅展示） */
  left?: number
}

interface ToastState {
  toasts: ToastItem[]
  push: (kind: ToastKind, title: string, description?: string, duration?: number) => void
  dismiss: (id: string) => void
}

let seq = 0

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (kind, title, description, duration = 4200) => {
    const id = `toast_${Date.now()}_${seq++}`
    set((s) => ({ toasts: [...s.toasts, { id, kind, title, description, duration }] }))
    if (duration > 0) {
      setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
      }, duration)
    }
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

export const toast = {
  success: (title: string, description?: string) =>
    useToastStore.getState().push('success', title, description),
  error: (title: string, description?: string) =>
    useToastStore.getState().push('error', title, description),
  info: (title: string, description?: string) =>
    useToastStore.getState().push('info', title, description),
  warning: (title: string, description?: string) =>
    useToastStore.getState().push('warning', title, description),
}
