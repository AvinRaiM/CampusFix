import type { ReactNode } from 'react'
import { CalendarClock, MapPin, RotateCcw, UserRound } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { PriorityBadge, StatusBadge } from '@/components/StatusBadge'
import type { IssueCategory, IssueStatus, Priority } from '@/lib/api-types'
import { cn } from '@/lib/utils'

const priorityBarStyles: Record<Priority, string> = {
  Low: 'bg-slate-300 dark:bg-slate-600',
  Medium: 'bg-sky-400',
  High: 'bg-orange-400',
  Urgent: 'bg-rose-500',
}

export type CardIssueLike = {
  id: string
  title: string
  category: IssueCategory
  location: string
  status: IssueStatus | 'Resolved'
  priority: Priority
  reportedBy: string
  assignee: string
  updated: string
  due?: string
  description: string
  reopenCount?: number
}

type IssueCardProps = {
  issue: CardIssueLike
  action?: ReactNode
  className?: string
}

export default function IssueCard({ issue, action, className }: IssueCardProps) {
  const isReopened =
    issue.status === 'Reopened' || (issue.reopenCount ?? 0) > 0

  return (
    <Card
      className={cn(
        'relative flex flex-col border-[#E2EAF5] bg-[#FFFFFF] shadow-[0_4px_20px_rgba(30,64,175,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#BFD5F8] hover:shadow-[0_8px_24px_rgba(30,64,175,0.09)]',
        issue.status === 'Reopened' && 'ring-1 ring-[#F5DFB0]',
        className,
      )}
    >
      <span
        className={cn(
          'absolute inset-y-0 left-0 w-1',
          priorityBarStyles[issue.priority],
        )}
        aria-hidden="true"
      />

      <CardHeader className="pl-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge
            variant="outline"
            className="border-[#E2EAF5] bg-[#F3F7FF] font-mono text-[0.7rem] font-semibold text-[#2864EF]"
          >
            {issue.id}
          </Badge>
          <StatusBadge status={issue.status} />
          <PriorityBadge priority={issue.priority} />
          {isReopened ? (
            <Badge
              variant="outline"
              className="gap-1 border-[#F5DFB0] bg-[#FEF8EC] text-[0.65rem] font-semibold text-[#B7791F]"
            >
              <RotateCcw className="size-3" />
              Reopened by Student
            </Badge>
          ) : null}
        </div>
        <CardTitle className="pt-1 text-base leading-snug font-semibold text-[#111827]">
          {issue.title}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4 pl-5">
        <p className="line-clamp-2 text-sm text-[#374151]">
          {issue.description}
        </p>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#374151]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5 text-[#111827]" />
              {issue.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <UserRound className="size-3.5 text-[#111827]" />
              {issue.assignee}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="size-3.5 text-[#111827]" />
              {issue.updated}
            </span>
          </div>
          {action}
        </div>
      </CardContent>
    </Card>
  )
}
