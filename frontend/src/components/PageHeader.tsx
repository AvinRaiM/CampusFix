import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

type PageHeaderProps = {
  title: string
  eyebrow?: string
  description?: string
  icon?: LucideIcon
  actions?: ReactNode
  demo?: boolean
  className?: string
}

export default function PageHeader({
  title,
  eyebrow,
  description,
  icon: Icon,
  actions,
  demo = true,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0 space-y-1.5">
        {eyebrow ? (
          <p className="flex items-center gap-2 text-[0.7rem] font-semibold tracking-[0.14em] text-primary uppercase">
            <span className="h-1 w-6 rounded-full bg-primary/60" aria-hidden="true" />
            {eyebrow}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2.5">
          {Icon ? (
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
              <Icon className="size-4.5" />
            </span>
          ) : null}
          <h1 className="text-2xl font-semibold tracking-tight text-balance text-[#0f172a] md:text-3xl">
            {title}
          </h1>
          {demo ? (
            <Badge
              variant="outline"
              className="border-dashed text-[0.65rem] font-medium text-muted-foreground"
            >
              Demo data
            </Badge>
          ) : null}
        </div>

        {description ? (
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>

      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  )
}
