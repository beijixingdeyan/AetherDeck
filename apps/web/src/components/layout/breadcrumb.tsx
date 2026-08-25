import { motion } from 'framer-motion'
import { ChevronRight, Home } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { breadcrumbSlide } from '@/lib/motion'
import { findNavByPath } from '@/lib/nav'

/** 面包屑：路径切换时滑动过渡 */
export function Breadcrumb() {
  const { pathname } = useLocation()
  const nav = findNavByPath(pathname)
  const crumbs = [
    { label: 'AetherDeck', path: '/dashboard' },
    ...(nav ? [{ label: nav.label, path: nav.path }] : []),
  ]
  return (
    <nav aria-label="面包屑" className="flex items-center gap-1.5 text-sm">
      <motion.span key="bc-root" variants={breadcrumbSlide} initial="hidden" animate="show">
        <Link
          to="/dashboard"
          className="flex items-center gap-1 text-faint transition-colors hover:text-muted"
        >
          <Home size={14} />
        </Link>
      </motion.span>
      {crumbs.slice(1).map((c) => (
        <motion.span
          key={c.path}
          variants={breadcrumbSlide}
          initial="hidden"
          animate="show"
          className="flex items-center gap-1.5"
        >
          <ChevronRight size={13} className="text-faint" />
          <span className="font-medium text-foreground">{c.label}</span>
        </motion.span>
      ))}
    </nav>
  )
}
