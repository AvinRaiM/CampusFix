import { useState } from 'react'
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  PlusCircle,
  Search,
  Timer,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import EmptyState from '@/components/EmptyState'
import IssueCard from '@/components/IssueCard'
import PageHeader from '@/components/PageHeader'
import StatCard from '@/components/StatCard'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { IssueStatus } from '@/lib/demo-issues'
import {
  countByStatus,
  studentIssues,
  studentName,
} from '@/lib/demo-issues'
import { cn } from '@/lib/utils'

type FilterValue = IssueStatus | 'All'

const filters: { label: string; value: FilterValue }[] = [
  { label: 'All', value: 'All' },
  { label: 'Open', value: 'Open' },
  { label: 'In progress', value: 'In progress' },
  { label: 'Resolved', value: 'Resolved' },
]

export default function StudentDashboard() {
  const [filter, setFilter] = useState<FilterValue>('All')
  const counts = countByStatus(studentIssues)
  const visibleIssues =
    filter === 'All'
      ? studentIssues
      : studentIssues.filter((issue) => issue.status === filter)

  const filterCounts: Record<FilterValue, number> = {
    All: counts.total,
    Open: counts.open,
    'In progress': counts.inProgress,
    Resolved: counts.resolved,
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Student workspace"
        title={`Welcome back, ${studentName.split(' ')[0]}`}
        description="Here is what is happening with your reports this week. Submit a new issue or follow an existing ticket to its resolution."
        actions={
          <Button asChild>
            <Link to="/report">
              <PlusCircle />
              New report
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total reports"
          value={counts.total}
          hint="This semester"
          icon={ClipboardList}
          tone="primary"
          trend="+2"
          trendDirection="up"
        />
        <StatCard
          label="Open"
          value={counts.open}
          hint="Waiting for triage"
          icon={Clock3}
          tone="amber"
          trend="Needs action"
          trendDirection="flat"
        />
        <StatCard
          label="In progress"
          value={counts.inProgress}
          hint="Staff assigned"
          icon={Timer}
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
          trend="+1 this week"
          trendDirection="up"
        />
      </div>

      <Card>
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle>My reports</CardTitle>
              <CardDescription>
                Static demo data — live tickets arrive with the API.
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {filters.map((item) => {
                const active = filter === item.value
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setFilter(item.value)}
                    aria-pressed={active}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                      active
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    {item.label}
                    <span
                      className={cn(
                        'rounded-full px-1 text-[0.65rem] tabular-nums',
                        active
                          ? 'bg-primary-foreground/20'
                          : 'bg-muted text-muted-foreground',
                      )}
                    >
                      {filterCounts[item.value]}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {visibleIssues.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No reports in this status"
              description="Try a different filter, or create a new report to get started."
              action={
                <Button variant="outline" size="sm" onClick={() => setFilter('All')}>
                  Show all reports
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
                      <TableHead className="hidden lg:table-cell">
                        Location
                      </TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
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
                            {issue.category}
                          </span>
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground lg:table-cell">
                          {issue.location}
                        </TableCell>
                        <TableCell>
                          <span className="text-xs font-medium text-muted-foreground">
                            {issue.priority}
                          </span>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={issue.status} />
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
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
            <CardDescription>
              The two things students do most often.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <Link
              to="/report"
              className="group flex items-start gap-3 rounded-xl border bg-muted/20 p-4 transition-all hover:border-primary/40 hover:bg-primary/5"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <PlusCircle className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-sm font-medium">
                  Report an issue
                  <ArrowUpRight className="size-3.5 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                  Add a photo, location, and priority in under a minute.
                </span>
              </span>
            </Link>

            <Link
              to="/track"
              className="group flex items-start gap-3 rounded-xl border bg-muted/20 p-4 transition-all hover:border-primary/40 hover:bg-primary/5"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Search className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-sm font-medium">
                  Track a ticket
                  <ArrowUpRight className="size-3.5 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                  Search a ticket ID to see its status timeline.
                </span>
              </span>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="size-4 text-primary" />
              Recent activity
            </CardTitle>
            <CardDescription>Latest updates on your tickets.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {studentIssues.slice(0, 4).map((issue) => (
              <div key={issue.id} className="flex items-start gap-2.5">
                <span
                  className={cn(
                    'mt-1.5 size-1.5 shrink-0 rounded-full',
                    issue.status === 'Resolved'
                      ? 'bg-emerald-500'
                      : issue.status === 'In progress'
                        ? 'bg-primary'
                        : 'bg-amber-500',
                  )}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium">{issue.title}</p>
                  <p className="text-[0.7rem] text-muted-foreground">
                    {issue.status} · {issue.updated}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
