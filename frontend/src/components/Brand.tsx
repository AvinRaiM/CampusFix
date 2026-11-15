import { Building2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

type BrandProps = {
  to?: string
  subtitle?: string
  onClick?: () => void
  className?: string
}

export default function Brand({
  to = '/',
  subtitle,
  onClick,
  className,
}: BrandProps) {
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
        <span className="text-[0.95rem] font-semibold tracking-tight">
          CampusFix
        </span>
        {subtitle ? (
          <span className="mt-1 text-[0.6rem] font-medium tracking-[0.16em] text-muted-foreground uppercase">
            {subtitle}
          </span>
        ) : null}
      </span>
    </Link>
  )
}
