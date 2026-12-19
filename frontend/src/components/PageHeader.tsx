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
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#EFF6FF] px-3 py-0.5 text-[0.68rem] font-semibold tracking-[0.14em] text-[#4338CA] uppercase">
            <span className="size-1.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
            {eyebrow}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2.5">
          {Icon ? (
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#111827] ring-1 ring-[#CBD5E1]">
              <Icon className="size-4.5" />
            </span>
          ) : null}
          <h1 className="text-2xl font-semibold tracking-tight text-balance text-[#172554] md:text-3xl">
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
          <p className="max-w-2xl text-sm leading-relaxed text-[#374151]">
            {description}
          </p>
        ) : null}
      </div>

      {actions ? (
        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
          {actions}
        </div>
      ) : null}
    </header>
  )
}
