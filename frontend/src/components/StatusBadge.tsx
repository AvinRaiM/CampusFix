import { Badge } from '@/components/ui/badge'
import type { IssueStatus, Priority } from '@/lib/api-types'
import { cn } from '@/lib/utils'

type AnyIssueStatus = IssueStatus | 'Resolved'

const statusStyles: Record<AnyIssueStatus, string> = {
  Open: 'bg-[#F59E0B]/15 text-[#FBBF24] ring-[#F59E0B]/35',
  'In progress': 'bg-[#8B5CF6]/15 text-[#C4B5FD] ring-[#8B5CF6]/35',
  'Awaiting Student Confirmation':
    'bg-[#22D3EE]/15 text-[#67E8F9] ring-[#22D3EE]/35',
  Reopened: 'bg-[#F97316]/15 text-[#FDBA74] ring-[#F97316]/35',
  Closed: 'bg-[#22C55E]/15 text-[#4ADE80] ring-[#22C55E]/35',
  Resolved: 'bg-[#22C55E]/15 text-[#4ADE80] ring-[#22C55E]/35',
}

const statusDotStyles: Record<AnyIssueStatus, string> = {
  Open: 'bg-[#F59E0B]',
  'In progress': 'bg-[#8B5CF6]',
  'Awaiting Student Confirmation': 'bg-[#22D3EE]',
  Reopened: 'bg-[#F97316]',
  Closed: 'bg-[#22C55E]',
  Resolved: 'bg-[#22C55E]',
}

const priorityStyles: Record<Priority, string> = {
  Low: 'bg-[#263653] text-[#CBD5E1] ring-[#34445F]',
  Medium: 'bg-[#22D3EE]/15 text-[#67E8F9] ring-[#22D3EE]/35',
  High: 'bg-[#F59E0B]/15 text-[#FBBF24] ring-[#F59E0B]/35',
  Urgent: 'bg-[#F87171]/15 text-[#FCA5A5] ring-[#F87171]/35',
}

const priorityDotStyles: Record<Priority, string> = {
  Low: 'bg-[#94A3B8]',
  Medium: 'bg-[#22D3EE]',
  High: 'bg-[#F59E0B]',
  Urgent: 'bg-[#F87171]',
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
