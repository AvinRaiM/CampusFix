import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

/**
 * Lightweight skeleton placeholder for subsequent dashboard data loads.
 */
export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-md bg-muted/80 motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  )
}
