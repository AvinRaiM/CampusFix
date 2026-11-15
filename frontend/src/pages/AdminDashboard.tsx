import { useState } from 'react'
import {
  CheckCircle2,
  ClipboardList,
  Search,
  SlidersHorizontal,
  Timer,
  Users,
} from 'lucide-react'
import AnalyticsChart from '@/components/AnalyticsChart'
import EmptyState from '@/components/EmptyState'
import IssueCard from '@/components/IssueCard'
import PageHeader from '@/components/PageHeader'
import StatCard from '@/components/StatCard'
import { PriorityBadge, StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { IssueStatus, Priority } from '@/lib/demo-issues'
import {
  countByStatus,
  demoIssues,
  teamWorkload,
  weeklyActivity,
} from '@/lib/demo-issues'
import { cn } from '@/lib/utils'

type StatusFilter = IssueStatus | 'All'
type PriorityFilter = Priority | 'All'

const statusFilters: StatusFilter[] = ['All', 'Open', 'In progress', 'Resolved']
const priorityOptions: PriorityFilter[] = [
  'All',
  'Low',
  'Medium',
  'High',
  'Urgent',
]

const selectClassName =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

function workloadTone(percent: number) {
  if (percent >= 80) return 'bg-rose-500'
  if (percent >= 60) return 'bg-amber-500'
  return 'bg-primary'
}

export default function AdminDashboard() {
  const [status, setStatus] = useState<StatusFilter>('All')
  const [priority, setPriority] = useState<PriorityFilter>('All')
  const [query, setQuery] = useState('')

  const counts = countByStatus(demoIssues)
  const reportedTotal = weeklyActivity.reduce(
    (sum, point) => sum + point.reported,
    0,
  )
  const resolvedTotal = weeklyActivity.reduce(
    (sum, point) => sum + point.resolved,
    0,
  )
  const netChange = reportedTotal - resolvedTotal

  const visibleIssues = demoIssues.filter((issue) => {
    const matchesStatus = status === 'All' || issue.status === status
    const matchesPriority = priority === 'All' || issue.priority === priority
    const haystack =
      `${issue.id} ${issue.title} ${issue.location} ${issue.assignee}`.toLowerCase()
    const matchesQuery = haystack.includes(query.trim().toLowerCase())
    return matchesStatus && matchesPriority && matchesQuery
  })

  const resetFilters = () => {
    setStatus('All')
    setPriority('All')
    setQuery('')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Campus operations"
        title="Admin dashboard"
        description="Campus-wide issue volume, priorities, and team workload. Triage new reports and keep response times predictable."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total reports"
          value={counts.total}
          hint="All time"
          icon={ClipboardList}
          tone="primary"
          trend="+12%"
          trendDirection="up"
        />
        <StatCard
          label="Open"
          value={counts.open}
          hint="Awaiting triage"
          icon={Timer}
          tone="amber"
          trend="Review today"
          trendDirection="flat"
        />
        <StatCard
          label="In progress"
          value={counts.inProgress}
          hint="Staff assigned"
          icon={Users}
          tone="violet"
          trend="On track"
          trendDirection="up"
        />
        <StatCard
          label="Resolved"
          value={counts.resolved}
          hint="Confirmed fixed"
          icon={CheckCircle2}
          tone="emerald"
          trend="+8 this week"
          trendDirection="up"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Weekly issue flow</CardTitle>
            <CardDescription>
              Reported versus resolved tickets over the last seven days.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AnalyticsChart data={weeklyActivity} />

            <div className="mt-5 grid grid-cols-3 gap-3 border-t pt-4">
              <div>
                <p className="text-xs text-muted-foreground">Reported</p>
                <p className="text-lg font-semibold tabular-nums">
                  {reportedTotal}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Resolved</p>
                <p className="text-lg font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {resolvedTotal}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Net backlog</p>
                <p
                  className={cn(
                    'text-lg font-semibold tabular-nums',
                    netChange > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400',
                  )}
                >
                  {netChange > 0 ? '+' : ''}
                  {netChange}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Team workload</CardTitle>
            <CardDescription>
              Open assignments against each team&apos;s capacity.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {teamWorkload.map((team) => {
              const percent = Math.round((team.assigned / team.capacity) * 100)
              return (
                <div key={team.team}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2 font-medium">
                      <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-[0.65rem] font-semibold text-primary">
                        {team.team.charAt(0)}
                      </span>
                      {team.team}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {team.assigned}/{team.capacity}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn('h-full rounded-full', workloadTone(percent))}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              )
            })}

            <p className="rounded-lg border border-dashed bg-muted/30 p-2.5 text-[0.7rem] leading-relaxed text-muted-foreground">
              Teams above 80% capacity are highlighted so work can be
              rebalanced before deadlines slip.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="gap-4">
          <div className="space-y-1">
            <CardTitle>All reported issues</CardTitle>
            <CardDescription>
              Filter by status, priority, or search for a ticket. Demo data only.
            </CardDescription>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {statusFilters.map((item) => {
                const active = status === item
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setStatus(item)}
                    aria-pressed={active}
                    className={cn(
                      'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                      active
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    {item}
                  </button>
                )
              })}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search tickets…"
                  className="h-8 pl-8 sm:w-56"
                  aria-label="Search tickets"
                />
              </div>

              <div className="relative">
                <SlidersHorizontal className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <select
                  value={priority}
                  onChange={(event) =>
                    setPriority(event.target.value as PriorityFilter)
                  }
                  className={cn(selectClassName, 'pl-8 sm:w-40')}
                  aria-label="Filter by priority"
                >
                  {priorityOptions.map((option) => (
                    <option key={option} value={option}>
                      {option === 'All' ? 'All priorities' : option}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {visibleIssues.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No tickets match these filters"
              description="Clear the search and try a different status or priority."
              action={
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Reset filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ticket</TableHead>
                      <TableHead>Issue</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden lg:table-cell">
                        Assigned
                      </TableHead>
                      <TableHead className="hidden xl:table-cell">
                        Updated
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleIssues.map((issue) => (
                      <TableRow key={issue.id}>
                        <TableCell className="font-mono text-xs">
                          {issue.id}
                        </TableCell>
                        <TableCell className="max-w-64">
                          <span className="block truncate font-medium">
                            {issue.title}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            {issue.category} · {issue.location}
                          </span>
                        </TableCell>
                        <TableCell>
                          <PriorityBadge priority={issue.priority} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={issue.status} />
                        </TableCell>
                        <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                          {issue.assignee}
                        </TableCell>
                        <TableCell className="hidden text-xs text-muted-foreground xl:table-cell">
                          {issue.updated}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-3 md:hidden">
                {visibleIssues.map((issue) => (
                  <IssueCard key={issue.id} issue={issue} />
                ))}
              </div>

              <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                <Badge variant="outline" className="text-[0.65rem]">
                  {visibleIssues.length} of {demoIssues.length}
                </Badge>
                tickets shown · assignee and status changes are not wired up yet
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
