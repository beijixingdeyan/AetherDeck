import { useEffect, useRef, useState } from 'react'
import { useInView } from 'framer-motion'
import { COUNT_UP_DURATION, COUNT_UP_EASE } from '@/lib/motion'

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

export interface CountUpProps {
  value: number
  duration?: number
  decimals?: number
  className?: string
  /** 延迟启动（stagger） */
  delay?: number
  'data-testid'?: string
}

/** 数字计数滚动动画（CountUp）：进入视口后从 0 滚到目标值 */
export function CountUp({
  value,
  duration = COUNT_UP_DURATION,
  decimals = 0,
  className,
  delay = 0,
  'data-testid': dataTestid,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-30px' })
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (!inView) return
    let raf = 0
    let started = false
    const startAt = performance.now() + delay * 1000
    const tick = (now: number) => {
      if (now < startAt) {
        raf = requestAnimationFrame(tick)
        return
      }
      if (!started) started = true
      const p = Math.min(1, (now - startAt) / (duration * 1000))
      setDisplay(value * (COUNT_UP_EASE ? easeOutCubic(p) : p))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, value, duration, delay])

  const formatted = new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(display)

  return (
    <span ref={ref} className={className} data-testid={dataTestid}>
      {formatted}
    </span>
  )
}
