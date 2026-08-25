import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'

/** 查询成功时的轻微"粒子"反馈（组合理念：AI 感渲染） */
export function ConfettiSpark({ active }: { active: boolean }) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key={`spark-${Date.now()}`}
          className="pointer-events-none relative flex h-0 items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {Array.from({ length: 8 }).map((_, i) => {
            const angle = (i / 8) * Math.PI * 2
            return (
              <motion.span
                key={i}
                className="absolute"
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{
                  x: Math.cos(angle) * 60,
                  y: Math.sin(angle) * 60,
                  opacity: 0,
                  scale: 0.3,
                }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
              >
                <Sparkles size={12} className="text-primary" />
              </motion.span>
            )
          })}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
