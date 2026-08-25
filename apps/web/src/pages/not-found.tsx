import { motion } from 'framer-motion'
import { Compass } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center gap-4"
      >
        <div className="text-gradient text-8xl font-black tracking-tight" aria-hidden>
          404
        </div>
        <EmptyState
          variant="search"
          title="页面走丢了"
          description="你访问的路径不存在，或已被移动到新的位置"
        />
        <Link to="/dashboard">
          <Button>
            <Compass size={15} />
            返回指挥看板
          </Button>
        </Link>
      </motion.div>
    </div>
  )
}
