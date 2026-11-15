import type { ReactNode } from 'react'
import { CalendarClock, MapPin, UserRound } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { PriorityBadge, StatusBadge } from '@/components/StatusBadge'
import type { DemoIssue, Priority } from '@/lib/demo-issues'
import { cn } from '@/lib/utils'

const priorityBarStyles: Record<Priority, string> = {
  Low: 'bg-slate-300 dark:bg-slate-600',
  Medium: 'bg-sky-400',
  High: 'bg-orange-400',
  Urgent: 'bg-rose-500',
}

type IssueCardProps = {
  issue: DemoIssue
  action?: ReactNode
  className?: string
}

export default function IssueCard({ issue, action, className }: IssueCardProps) {
  return (
    <Card
      className={cn(
        'relative flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/5',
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
          <Badge variant="outline" className="font-mono text-[0.7rem]">
            {issue.id}
          </Badge>
          <StatusBadge status={issue.status} />
          <PriorityBadge priority={issue.priority} />
        </div>
        <CardTitle className="text-base leading-snug text-balance">
          {issue.title}
        </CardTitle>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" />
          <span className="truncate">{issue.location}</span>
        </p>
      </CardHeader>

      <CardContent className="mt-auto space-y-3 pl-5">
        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {issue.description}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <UserRound className="size-3.5 shrink-0" />
            <span className="truncate">{issue.assignee}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <CalendarClock className="size-3.5 shrink-0" />
            {issue.due ?? issue.updated}
          </span>
        </div>

        {action ? <div className="pt-0.5">{action}</div> : null}
      </CardContent>
    </Card>
  )
}
