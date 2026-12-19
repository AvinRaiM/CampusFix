import type { LucideIcon } from 'lucide-react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export type StatTone = 'primary' | 'amber' | 'emerald' | 'rose' | 'violet' | 'cyan'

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
  primary: 'bg-[#EFF4FF] text-[#111827] ring-[#CBD5E1]',
  amber: 'bg-[#FEF8EC] text-[#111827] ring-[#CBD5E1]',
  emerald: 'bg-emerald-50 text-[#111827] ring-[#CBD5E1]',
  rose: 'bg-rose-50 text-[#111827] ring-[#CBD5E1]',
  violet: 'bg-[#F4F1FF] text-[#111827] ring-[#CBD5E1]',
  cyan: 'bg-[#ECFAFE] text-[#111827] ring-[#CBD5E1]',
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

const toneBarStyles: Record<StatTone, string> = {
  primary: 'from-[#4338CA] to-[#2563EB]',
  amber: 'from-[#D97706] to-[#F59E0B]',
  emerald: 'from-[#16A34A] to-[#22C55E]',
  rose: 'from-[#EA580C] to-[#F97316]',
  violet: 'from-[#7C3AED] to-[#8B5CF6]',
  cyan: 'from-[#0891B2] to-[#06B6D4]',
}

const toneGlowStyles: Record<StatTone, string> = {
  primary: 'bg-[#2864EF]/8',
  amber: 'bg-[#F59E0B]/10',
  emerald: 'bg-[#10B981]/10',
  rose: 'bg-[#F43F5E]/10',
  violet: 'bg-[#6941C6]/8',
  cyan: 'bg-[#19B8C9]/10',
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
        'group/card relative overflow-hidden border-[#E2E8F0] bg-[#FFFFFF] pt-0 shadow-[0_4px_20px_rgba(23,59,114,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#BFD5F8] hover:shadow-[0_12px_28px_rgba(23,59,114,0.10)]',
        className,
      )}
    >
      <div
        className={cn('h-1 w-full bg-gradient-to-r', toneBarStyles[tone])}
        aria-hidden="true"
      />
      <div
        className={cn(
          'pointer-events-none absolute -top-8 -right-8 size-28 rounded-full blur-2xl transition-opacity duration-200 group-hover/card:opacity-100',
          toneGlowStyles[tone],
        )}
        aria-hidden="true"
      />
      <CardContent className="relative flex items-start justify-between gap-4 pt-3.5">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#000000]">{label}</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-[#000000]">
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
              <span className="text-xs font-medium text-[#111827]">{hint}</span>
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
