import { useId } from 'react'
import { cn } from '@/lib/utils'

type ActivityPoint = {
  day: string
  reported: number
  resolved: number
}

type AnalyticsChartProps = {
  data: ActivityPoint[]
  className?: string
  animateBars?: boolean
  dark?: boolean
}

/**
 * Dependency-free SVG chart. Reported issues render as bars, resolved issues as
 * a trend line with a soft area fill.
 */
export default function AnalyticsChart({
  data,
  className,
  animateBars = false,
  dark = false,
}: AnalyticsChartProps) {
  const rawId = useId()
  const gradientId = `chart-area-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`

  const width = 720
  const height = 260
  const padding = { top: 20, right: 14, bottom: 34, left: 36 }
  const innerWidth = width - padding.left - padding.right
  const innerHeight = height - padding.top - padding.bottom
  const baseline = padding.top + innerHeight

  const peak = Math.max(
    1,
    ...data.map((point) => Math.max(point.reported, point.resolved)),
  )
  const step = Math.max(1, Math.ceil(peak / 4 / 5) * 5)
  const ceiling = step * 4
  const slot = innerWidth / Math.max(data.length, 1)
  const barWidth = Math.min(24, slot * 0.36)

  const centerX = (index: number) => padding.left + slot * index + slot / 2
  const pointY = (value: number) => baseline - (value / ceiling) * innerHeight

  const linePoints = data
    .map((point, index) => `${centerX(index)},${pointY(point.resolved)}`)
    .join(' ')

  const areaPath = data.length
    ? `M ${centerX(0)} ${baseline} L ${data
        .map((point, index) => `${centerX(index)} ${pointY(point.resolved)}`)
        .join(' L ')} L ${centerX(data.length - 1)} ${baseline} Z`
    : ''

  const gridValues = [0, 1, 2, 3, 4].map((index) => index * step)

  return (
    <div className={cn('space-y-3', className)}>
      <div
        className={cn(
          'flex flex-wrap items-center gap-4 text-xs',
          dark ? 'text-[#E2E8F0]' : 'text-muted-foreground',
        )}
      >
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-sm bg-chart-1" aria-hidden="true" />
          Reported
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-sm bg-chart-4" aria-hidden="true" />
          Resolved
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="Weekly reported and resolved issues"
      >
        <title>Weekly reported and resolved issues</title>

        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-4)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--chart-4)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {gridValues.map((value) => {
          const y = pointY(value)
          return (
            <g key={value}>
              <line
                x1={padding.left}
                y1={y}
                x2={width - padding.right}
                y2={y}
                stroke={dark ? 'rgba(148, 163, 184, 0.25)' : 'var(--border)'}
                strokeDasharray={value === 0 ? undefined : '4 6'}
                strokeWidth="1"
              />
              <text
                x={padding.left - 8}
                y={y + 3.5}
                textAnchor="end"
                className={cn(
                  'text-[10px]',
                  dark ? 'fill-[#CBD5E1]' : 'fill-muted-foreground',
                )}
              >
                {value}
              </text>
            </g>
          )
        })}

        {data.map((point, index) => {
          const x = centerX(index) - barWidth / 2
          const y = pointY(point.reported)
          return (
            <rect
              key={point.day}
              x={x}
              y={y}
              width={barWidth}
              height={Math.max(2, baseline - y)}
              rx="4"
              fill="var(--chart-1)"
              opacity="0.9"
              className={animateBars ? 'cf-chart-bar-grow' : undefined}
              style={
                animateBars
                  ? { animationDelay: `${220 + index * 55}ms` }
                  : undefined
              }
            >
              <title>
                {point.day}: {point.reported} reported
              </title>
            </rect>
          )
        })}

        {areaPath ? <path d={areaPath} fill={`url(#${gradientId})`} /> : null}

        <polyline
          points={linePoints}
          fill="none"
          stroke="var(--chart-4)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {data.map((point, index) => (
          <circle
            key={point.day}
            cx={centerX(index)}
            cy={pointY(point.resolved)}
            r="3.5"
            fill={dark ? '#151F35' : 'var(--background)'}
            stroke="var(--chart-4)"
            strokeWidth="2"
          >
            <title>
              {point.day}: {point.resolved} resolved
            </title>
          </circle>
        ))}

        {data.map((point, index) => (
          <text
            key={point.day}
            x={centerX(index)}
            y={height - 10}
            textAnchor="middle"
            className={cn(
              'text-[11px]',
              dark ? 'fill-[#CBD5E1]' : 'fill-muted-foreground',
            )}
          >
            {point.day}
          </text>
        ))}
      </svg>
    </div>
  )
}
