import type { LucideIcon } from 'lucide-react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export type StatTone = 'primary' | 'amber' | 'emerald' | 'rose' | 'violet'

type StatCardProps = {
  label: string
  value: string | number
  hint?: string
  icon: LucideIcon
  tone?: StatTone
  trend?: string
  trendDirection?: 'up' | 'down' | 'flat'
  className?: string
}

const toneStyles: Record<StatTone, string> = {
  primary: 'bg-primary/10 text-primary ring-primary/15',
  amber: 'bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400',
  emerald:
    'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400',
  rose: 'bg-rose-500/10 text-rose-600 ring-rose-500/20 dark:text-rose-400',
  violet:
    'bg-violet-500/10 text-violet-600 ring-violet-500/20 dark:text-violet-400',
}

const trendStyles = {
  up: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  down: 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
  flat: 'bg-muted text-muted-foreground',
}

const trendIcons = {
  up: ArrowUpRight,
  down: ArrowDownRight,
  flat: Minus,
}

export default function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'primary',
  trend,
  trendDirection = 'up',
  className,
}: StatCardProps) {
  const TrendIcon = trendIcons[trendDirection]

  return (
    <Card
      className={cn(
        'group/card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/5',
        className,
      )}
    >
      <CardContent className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
            {value}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {trend ? (
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[0.7rem] font-semibold',
                  trendStyles[trendDirection],
                )}
              >
                <TrendIcon className="size-3" />
                {trend}
              </span>
            ) : null}
            {hint ? (
              <span className="text-xs text-muted-foreground">{hint}</span>
            ) : null}
          </div>
        </div>

        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-200 group-hover/card:scale-105',
            toneStyles[tone],
          )}
        >
          <Icon className="size-5" />
        </span>
      </CardContent>
    </Card>
  )
}
