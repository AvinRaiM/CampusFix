import { cn } from '@/lib/utils'

export type DonutSegment = {
  label: string
  value: number
  color: string
  dotClass: string
}

type StatusDonutChartProps = {
  segments: DonutSegment[]
  total: number
  emptyLabel?: string
}

export default function StatusDonutChart({
  segments,
  total,
  emptyLabel = 'No complaint data yet.',
}: StatusDonutChartProps) {
  if (total === 0) {
    return (
      <div className="flex min-h-[210px] items-center justify-center rounded-xl border border-dashed border-[#34445F] bg-[#151F35] p-6 text-center text-xs text-[#A7B4CA]">
        {emptyLabel}
      </div>
    )
  }

  const radius = 58
  const circumference = 2 * Math.PI * radius
  const activeSegments = segments.filter((segment) => segment.value > 0)

  const arcs = activeSegments.reduce<
    Array<
      DonutSegment & {
        fraction: number
        dashLength: number
        dashOffset: number
        endFraction: number
      }
    >
  >((acc, segment) => {
    const startFraction = acc.length > 0 ? acc[acc.length - 1]!.endFraction : 0
    const fraction = segment.value / total
    acc.push({
      ...segment,
      fraction,
      dashLength: fraction * circumference,
      dashOffset: -startFraction * circumference,
      endFraction: startFraction + fraction,
    })
    return acc
  }, [])

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <div className="relative flex size-44 shrink-0 items-center justify-center">
        <svg viewBox="0 0 160 160" className="size-full -rotate-90" aria-hidden="true">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="#EEF2F8"
            strokeWidth="18"
          />
          {arcs.map((arc) => (
            <circle
              key={arc.label}
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth="18"
              strokeDasharray={`${arc.dashLength} ${circumference}`}
              strokeDashoffset={arc.dashOffset}
              strokeLinecap="butt"
              className="transition-all duration-500 ease-out"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold tracking-tight tabular-nums text-[#172B4D]">
            {total}
          </span>
          <span className="text-[0.65rem] font-semibold tracking-wider text-[#94A3B8] uppercase">
            Total
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {segments.map((segment) => {
          const pct = total > 0 ? Math.round((segment.value / total) * 100) : 0
          return (
            <div
              key={segment.label}
              className="flex items-center justify-between gap-3 rounded-lg border border-[#34445F] bg-[#1C2942] px-3 py-1.5 text-xs"
            >
              <span className="flex min-w-0 items-center gap-2 font-medium text-[#F8FAFC]">
                <span
                  className={cn('size-2.5 shrink-0 rounded-full', segment.dotClass)}
                  aria-hidden="true"
                />
                <span className="truncate">{segment.label}</span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums text-[#172B4D]">
                {segment.value}{' '}
                <span className="font-normal text-[#94A3B8]">({pct}%)</span>
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
