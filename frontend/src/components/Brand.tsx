import { Building2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

type BrandProps = {
  to?: string
  subtitle?: string
  onClick?: () => void
  className?: string
  tone?: 'light' | 'dark'
}

export default function Brand({
  to = '/',
  subtitle,
  onClick,
  className,
  tone = 'light',
}: BrandProps) {
  const isDark = tone === 'dark'

  return (
    <Link
      to={to}
      onClick={onClick}
      className={cn('group flex items-center gap-2.5', className)}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-indigo-500 text-primary-foreground shadow-sm shadow-primary/30 transition-transform duration-200 group-hover:scale-105">
        <Building2 className="size-4" />
      </span>
      <span className="flex min-w-0 flex-col leading-none">
        <span
          className={cn(
            'text-[0.95rem] font-semibold tracking-tight',
            isDark ? 'text-[#FFFFFF]' : 'text-[#173B72]',
          )}
        >
          CampusFix
        </span>
        {subtitle ? (
          <span
            className={cn(
              'mt-1 text-[0.6rem] font-medium tracking-[0.16em] uppercase',
              isDark ? 'text-[#A8B6CC]' : 'text-muted-foreground',
            )}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </Link>
  )
}
