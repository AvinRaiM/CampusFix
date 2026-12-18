import { Badge } from '@/components/ui/badge'
import type { IssueStatus, Priority } from '@/lib/api-types'
import { cn } from '@/lib/utils'

type AnyIssueStatus = IssueStatus | 'Resolved'

const statusStyles: Record<AnyIssueStatus, string> = {
  Open: 'bg-blue-50 text-blue-700 ring-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/25',
  'In progress':
    'bg-primary/10 text-primary ring-primary/20 dark:bg-primary/20 dark:text-primary-foreground/90',
  'Awaiting Student Confirmation':
    'bg-cyan-50 text-cyan-800 ring-cyan-200/90 dark:bg-cyan-500/15 dark:text-cyan-300 dark:ring-cyan-500/25',
  Reopened:
    'bg-orange-50 text-orange-800 ring-orange-200/90 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-500/25',
  Closed:
    'bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/25',
  Resolved:
    'bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/25',
}

const statusDotStyles: Record<AnyIssueStatus, string> = {
  Open: 'bg-blue-500',
  'In progress': 'bg-primary',
  'Awaiting Student Confirmation': 'bg-cyan-500',
  Reopened: 'bg-orange-500',
  Closed: 'bg-emerald-500',
  Resolved: 'bg-emerald-500',
}

const priorityStyles: Record<Priority, string> = {
  Low: 'bg-slate-100 text-slate-700 ring-slate-200/80 dark:bg-slate-500/15 dark:text-slate-300 dark:ring-slate-400/20',
  Medium:
    'bg-sky-50 text-sky-700 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/25',
  High: 'bg-orange-50 text-orange-700 ring-orange-200/80 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-500/25',
  Urgent:
    'bg-rose-50 text-rose-700 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/25',
}

const priorityDotStyles: Record<Priority, string> = {
  Low: 'bg-slate-400',
  Medium: 'bg-sky-500',
  High: 'bg-orange-500',
  Urgent: 'bg-rose-500',
}

type BadgeProps = {
  className?: string
}

export function StatusBadge({
  status,
  className,
}: { status: AnyIssueStatus } & BadgeProps) {
  return (
    <Badge
      variant="ghost"
      className={cn(
        'gap-1.5 ring-1 ring-inset',
        statusStyles[status],
        className,
      )}
    >
      <span
        className={cn('size-1.5 rounded-full', statusDotStyles[status])}
        aria-hidden="true"
      />
      {status}
    </Badge>
  )
}

export function PriorityBadge({
  priority,
  className,
}: { priority: Priority } & BadgeProps) {
  return (
    <Badge
      variant="ghost"
      className={cn(
        'gap-1.5 ring-1 ring-inset',
        priorityStyles[priority],
        className,
      )}
    >
      <span
        className={cn('size-1.5 rounded-full', priorityDotStyles[priority])}
        aria-hidden="true"
      />
      {priority}
    </Badge>
  )
}
