import { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Loader2,
  PlusCircle,
  RefreshCw,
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
import { useAuth } from '@/context/AuthContext'
import type { IssueDto, IssueStatus } from '@/lib/api-types'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ApiError, api } from '@/services/api'

type FilterValue = IssueStatus | 'All'

type StatusCounts = {
  total: number
  open: number
  inProgress: number
  resolved: number
}

const PAGE_SIZE = 100
const MAX_PAGES = 5

const filters: { label: string; value: FilterValue }[] = [
  { label: 'All', value: 'All' },
  { label: 'Open', value: 'Open' },
  { label: 'In progress', value: 'In progress' },
  { label: 'Resolved', value: 'Resolved' },
]

function countIssues(issues: IssueDto[]): StatusCounts {
  return issues.reduce<StatusCounts>(
    (counts, issue) => {
      counts.total += 1
      if (issue.status === 'Open') counts.open += 1
      if (issue.status === 'In progress') counts.inProgress += 1
      if (issue.status === 'Resolved') counts.resolved += 1
      return counts
    },
    { total: 0, open: 0, inProgress: 0, resolved: 0 },
  )
}

export default function StudentDashboard() {
  const { user } = useAuth()
  const [filter, setFilter] = useState<FilterValue>('All')
  const [issues, setIssues] = useState<IssueDto[]>([])
  const [hiddenCount, setHiddenCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadIssues = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      // The API scopes student listings to issues they reported, so no
      // client-side reportedById filter is needed.
      const collected: IssueDto[] = []
      let page = 1
      let totalPages = 1
      let total = 0

      do {
        const result = await api.listIssues({
          limit: PAGE_SIZE,
          sort: 'newest',
          page,
        })
        collected.push(...result.items)
        totalPages = result.meta.totalPages
        total = result.meta.total
        page += 1
      } while (page <= totalPages && page <= MAX_PAGES)

      setIssues(collected)
      setHiddenCount(Math.max(0, total - collected.length))
    } catch (cause) {
      setIssues([])
      setHiddenCount(0)
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Unable to load your reports right now.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadIssues()
  }, [loadIssues])

  const counts = countIssues(issues)
  const visibleIssues =
    filter === 'All'
      ? issues
      : issues.filter((issue) => issue.status === filter)

  const filterCounts: Record<FilterValue, number> = {
    All: counts.total,
    Open: counts.open,
    'In progress': counts.inProgress,
    Resolved: counts.resolved,
  }

  const firstName = user?.displayName.trim().split(/\s+/)[0] ?? 'there'

  // The API sends an ISO timestamp so every viewer sees their own local time,
  // matching the tracking page.
  const updatedLabel = (issue: IssueDto) => formatDateTime(issue.updatedAt)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Student workspace"
        title={`Welcome back, ${firstName}`}
        description="Here is what is happening with your reports. Submit a new issue or follow an existing ticket to its resolution."
        demo={false}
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
          hint="Your reports"
          icon={ClipboardList}
          tone="primary"
        />
        <StatCard
          label="Open"
          value={counts.open}
          hint="Waiting for triage"
          icon={Clock3}
          tone="amber"
        />
        <StatCard
          label="In progress"
          value={counts.inProgress}
          hint="Staff working"
          icon={Timer}
          tone="violet"
        />
        <StatCard
          label="Resolved"
          value={counts.resolved}
          hint="Confirmed fixed"
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <Card className="cf-card-3d">
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle>My reports</CardTitle>
              <CardDescription>
                Live tickets reported by your account.
                {hiddenCount > 0
                  ? ` Showing the ${issues.length} most recent of ${issues.length + hiddenCount}.`
                  : ''}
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
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-muted/20 px-6 py-10 text-center">
              <Loader2 className="size-5 animate-spin text-primary" />
              <p className="text-sm font-medium">Loading your reports…</p>
              <p className="text-xs text-muted-foreground">
                Fetching the latest tickets from CampusFix.
              </p>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center"
            >
              <AlertCircle className="size-5 text-destructive" />
              <p className="text-sm font-medium text-destructive">
                Could not load your reports
              </p>
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                {error}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-1"
                onClick={() => void loadIssues()}
              >
                <RefreshCw />
                Try again
              </Button>
            </div>
          ) : issues.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No reports yet"
              description="Submit your first issue and it will appear here with live status updates."
              action={
                <Button asChild size="sm">
                  <Link to="/report">
                    <PlusCircle />
                    Report an issue
                  </Link>
                </Button>
              }
            />
          ) : visibleIssues.length === 0 ? (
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
                          <Link
                            to={`/track?code=${encodeURIComponent(issue.id)}`}
                            className="text-primary underline-offset-4 hover:underline"
                          >
                            {issue.id}
                          </Link>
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
                          {updatedLabel(issue)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-3 md:hidden">
                {visibleIssues.map((issue) => (
                  <IssueCard
                    key={issue.id}
                    issue={{ ...issue, updated: updatedLabel(issue) }}
                    action={
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/track?code=${encodeURIComponent(issue.id)}`}>
                          Track {issue.id}
                        </Link>
                      </Button>
                    }
                  />
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="cf-card-3d lg:col-span-2">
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
                  Pick a category and building, add a description, and attach a
                  photo.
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

        <Card className="cf-card-3d">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="size-4 text-primary" />
              Recent activity
            </CardTitle>
            <CardDescription>Latest updates on your tickets.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                Loading activity…
              </p>
            ) : error ? (
              <p className="text-xs text-muted-foreground">
                Activity is unavailable while reports cannot be loaded.
              </p>
            ) : issues.length === 0 ? (
              <p className="text-xs leading-relaxed text-muted-foreground">
                No activity yet. New reports and status changes will appear
                here.
              </p>
            ) : (
              issues.slice(0, 4).map((issue) => (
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
                    <p className="truncate text-xs font-medium">
                      <Link
                        to={`/track?code=${encodeURIComponent(issue.id)}`}
                        className="hover:text-primary hover:underline"
                      >
                        {issue.title}
                      </Link>
                    </p>
                    <p className="text-[0.7rem] text-muted-foreground">
                      {issue.status} · {updatedLabel(issue)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
