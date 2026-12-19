import { Badge } from '@/components/ui/badge'
import type { IssueStatus, Priority } from '@/lib/api-types'
import { cn } from '@/lib/utils'

type AnyIssueStatus = IssueStatus | 'Resolved'

const statusStyles: Record<AnyIssueStatus, string> = {
  Open: 'bg-[#EFF4FF] text-[#173B72] ring-[#BFD5F8]',
  'In progress': 'bg-[#F4F1FF] text-[#6941C6] ring-[#D9CEFA]',
  'Awaiting Student Confirmation':
    'bg-[#ECFAFE] text-[#087E9B] ring-[#BAE6F5]',
  Reopened: 'bg-[#FEF8EC] text-[#B7791F] ring-[#F5DFB0]',
  Closed: 'bg-emerald-50 text-emerald-700 ring-emerald-200/90',
  Resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200/90',
}

const statusDotStyles: Record<AnyIssueStatus, string> = {
  Open: 'bg-[#2864EF]',
  'In progress': 'bg-[#6941C6]',
  'Awaiting Student Confirmation': 'bg-[#087E9B]',
  Reopened: 'bg-[#B7791F]',
  Closed: 'bg-emerald-600',
  Resolved: 'bg-emerald-600',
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
