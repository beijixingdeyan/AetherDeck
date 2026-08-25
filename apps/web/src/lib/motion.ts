/**
 * Framer Motion 动画变体预设库 —— 全站动画统一出口。
 * 设计规范（动画时长/缓动标准）见 docs/MOTION_SPEC.md，与此处一一对应。
 */
import type { Transition, Variants } from 'framer-motion'

/** 标准缓动：Fast-Out Slow-In（接近 Apple/Linear 缓动） */
export const EASE = [0.22, 1, 0.36, 1] as const

/** 弹簧：开关、标签、小元素回弹（spring physics） */
export const SPRING: Transition = { type: 'spring', stiffness: 420, damping: 30, mass: 0.9 }

/** 软弹簧：卡片、面板 */
export const SPRING_SOFT: Transition = { type: 'spring', stiffness: 260, damping: 28 }

/** 向上淡入（页面区块入场） */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
}

/** 纯淡入 */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.4, ease: EASE } },
}

/** 缩放入场（弹窗、KPI） */
export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.92 },
  show: { opacity: 1, scale: 1, transition: { duration: 0.38, ease: EASE } },
}

/** 右侧滑入（toast、抽屉） */
export const slideInRight: Variants = {
  hidden: { opacity: 0, x: 64 },
  show: { opacity: 1, x: 0, transition: { duration: 0.42, ease: EASE } },
}

/** 列表 Stagger 容器：子项依次入场 */
export function staggerContainer(delayChildren = 0.06, staggerChildren = 0.07): Variants {
  return {
    hidden: {},
    show: { transition: { delayChildren, staggerChildren } },
  }
}

/** 列表 Stagger 子项 */
export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
}

/** 页面切换（路由级） */
export const pageTransition: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.34, ease: EASE } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2, ease: EASE } },
}

/** Tabs 内容区切换（淡入 + 位移动画） */
export const tabContent: Variants = {
  hidden: { opacity: 0, x: 14 },
  show: { opacity: 1, x: 0, transition: { duration: 0.3, ease: EASE } },
  exit: { opacity: 0, x: -10, transition: { duration: 0.18, ease: EASE } },
}

/** 面包屑滑动过渡 */
export const breadcrumbSlide: Variants = {
  hidden: { opacity: 0, x: -10 },
  show: { opacity: 1, x: 0, transition: { duration: 0.28, ease: EASE } },
}

/** 悬浮光斑背景 */
export const ambientBlob = (duration = 22): Variants => ({
  hidden: { opacity: 0, scale: 0.8 },
  show: {
    opacity: [0.5, 0.8, 0.5],
    scale: [1, 1.15, 1],
    x: [0, 40, -20, 0],
    y: [0, -30, 20, 0],
    transition: { duration, repeat: Infinity, ease: 'easeInOut' },
  },
})

/** 数字滚动动画参数 */
export const COUNT_UP_DURATION = 1.2
export const COUNT_UP_EASE = EASE
