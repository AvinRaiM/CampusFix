import { Badge } from '@/components/ui/badge'
import type { IssueStatus, Priority } from '@/lib/api-types'
import { cn } from '@/lib/utils'

type AnyIssueStatus = IssueStatus | 'Resolved'

const statusStyles: Record<AnyIssueStatus, string> = {
  Open: 'bg-amber-50 text-[#D97706] ring-amber-200',
  'In progress': 'bg-violet-50 text-[#7C3AED] ring-violet-200',
  'Awaiting Student Confirmation':
    'bg-cyan-50 text-[#0891B2] ring-cyan-200',
  Reopened: 'bg-orange-50 text-[#EA580C] ring-orange-200',
  Closed: 'bg-green-50 text-[#16A34A] ring-green-200',
  Resolved: 'bg-green-50 text-[#16A34A] ring-green-200',
}

const statusDotStyles: Record<AnyIssueStatus, string> = {
  Open: 'bg-[#D97706]',
  'In progress': 'bg-[#7C3AED]',
  'Awaiting Student Confirmation': 'bg-[#0891B2]',
  Reopened: 'bg-[#EA580C]',
  Closed: 'bg-[#16A34A]',
  Resolved: 'bg-[#16A34A]',
}

const priorityStyles: Record<Priority, string> = {
  Low: 'bg-slate-100 text-[#34445B] ring-slate-200/90',
  Medium: 'bg-[#ECFAFE] text-[#087E9B] ring-[#BAE6F5]',
  High: 'bg-[#FEF8EC] text-[#B7791F] ring-[#F5DFB0]',
  Urgent: 'bg-rose-50 text-rose-700 ring-rose-200/90',
}

const priorityDotStyles: Record<Priority, string> = {
  Low: 'bg-[#64748B]',
  Medium: 'bg-[#087E9B]',
  High: 'bg-[#B7791F]',
  Urgent: 'bg-rose-600',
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
