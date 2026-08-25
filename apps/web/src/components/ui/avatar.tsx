import { cn } from '@/lib/cn'
import { avatarHue } from '@/lib/format'

export interface AvatarProps {
  name: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizes = { sm: 'h-7 w-7 text-[10px]', md: 'h-9 w-9 text-xs', lg: 'h-12 w-12 text-sm' }

/** 姓名首字母头像（哈希色） */
export function Avatar({ name, size = 'md', className }: AvatarProps) {
  const hue = avatarHue(name)
  return (
    <span
      className={cn(
        'inline-flex flex-none items-center justify-center rounded-full font-semibold text-white select-none',
        sizes[size],
        className,
      )}
      style={{ background: `oklch(0.62 0.13 ${hue})` }}
      aria-label={name}
    >
      {name.slice(0, 1)}
    </span>
  )
}
