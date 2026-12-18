import { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Loader2,
  MapPin,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Timer,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import EmptyState from '@/components/EmptyState'
import { IssueCardsSkeleton } from '@/components/DashboardSkeletons'
import IssueCard from '@/components/IssueCard'
import PageHeader from '@/components/PageHeader'
import StatCard from '@/components/StatCard'
import { StatusBadge } from '@/components/StatusBadge'
import StudentVerificationCard from '@/components/StudentVerificationCard'
import { Badge } from '@/components/ui/badge'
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
import type { IssueDto, IssueStatus, NotificationDto } from '@/lib/api-types'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ApiError, api, NOTIFICATIONS_UPDATED_EVENT } from '@/services/api'

type FilterValue = IssueStatus | 'All'

type StatusCounts = {
  total: number
  open: number
  inProgress: number
  awaitingConfirmation: number
  reopened: number
  closed: number
}

const PAGE_SIZE = 100
const MAX_PAGES = 5

const filters: { label: string; value: FilterValue }[] = [
  { label: 'All', value: 'All' },
  { label: 'Open', value: 'Open' },
  { label: 'In progress', value: 'In progress' },
  { label: 'Awaiting Confirmation', value: 'Awaiting Student Confirmation' },
  { label: 'Reopened', value: 'Reopened' },
  { label: 'Closed', value: 'Closed' },
]

function countIssues(issues: IssueDto[]): StatusCounts {
  return issues.reduce<StatusCounts>(
    (counts, issue) => {
      counts.total += 1
      if (issue.status === 'Open') counts.open += 1
      if (issue.status === 'In progress') counts.inProgress += 1
      if (issue.status === 'Awaiting Student Confirmation') {
        counts.awaitingConfirmation += 1
      }
      if (issue.status === 'Reopened') counts.reopened += 1
      if (issue.status === 'Closed') counts.closed += 1
      return counts
    },
    {
      total: 0,
      open: 0,
      inProgress: 0,
      awaitingConfirmation: 0,
      reopened: 0,
      closed: 0,
    },
  )
}

export default function StudentDashboard() {
  const { user } = useAuth()
  const [filter, setFilter] = useState<FilterValue>('All')
  const [issues, setIssues] = useState<IssueDto[]>([])
  const [hiddenCount, setHiddenCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notifications, setNotifications] = useState<NotificationDto[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'success' | 'reopened'
    message: string
  } | null>(null)

  const loadNotifications = useCallback(async () => {
    try {
      const res = await api.listNotifications()
      setNotifications(res.items)
      setUnreadCount(res.unreadCount)
    } catch {
      // Keep current notifications if transient failure occurs.
    }
  }, [])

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

  useEffect(() => {
    let cancelled = false
    const sync = () => {
      void api
        .listNotifications()
        .then((res) => {
          if (cancelled) return
          setNotifications(res.items)
          setUnreadCount(res.unreadCount)
        })
        .catch(() => undefined)
    }
    sync()
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, sync)
    return () => {
      cancelled = true
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, sync)
    }
  }, [])

  const counts = countIssues(issues)
  const awaitingVerification = issues.filter(
    (issue) => issue.status === 'Awaiting Student Confirmation',
  )
  const visibleIssues =
    filter === 'All'
      ? issues
      : issues.filter((issue) => issue.status === filter)

  const filterCounts: Record<FilterValue, number> = {
    All: counts.total,
    Open: counts.open,
    'In progress': counts.inProgress,
    'Awaiting Student Confirmation': counts.awaitingConfirmation,
    Reopened: counts.reopened,
    Closed: counts.closed,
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
          <Button asChild className="cf-btn-primary">
            <Link to="/report">
              <PlusCircle />
              New report
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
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
          label="Awaiting confirm"
          value={counts.awaitingConfirmation}
          hint="Verify fix"
          icon={Bell}
          tone="primary"
        />
        <StatCard
          label="Closed"
          value={counts.closed}
          hint="Confirmed fixed"
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      {feedbackBanner ? (
        <div
          role="status"
          className={cn(
            'flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium',
            feedbackBanner.tone === 'success'
              ? 'border-emerald-200 bg-emerald-50/90 text-emerald-800'
              : 'border-orange-200 bg-orange-50/90 text-orange-900',
          )}
        >
          <span className="flex items-center gap-2">
            {feedbackBanner.tone === 'success' ? (
              <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
            ) : (
              <RotateCcw className="size-4 shrink-0 text-orange-600" />
            )}
            {feedbackBanner.message}
          </span>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-xs font-semibold opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {awaitingVerification.length > 0 ? (
        <Card className="cf-card-3d border-cyan-200/90 bg-cyan-50/35">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-[#142B50]">
              <Bell className="size-4 text-cyan-600" />
              Pending Resolution Verification ({awaitingVerification.length})
            </CardTitle>
            <CardDescription>
              The maintenance team marked these complaints as resolved. Confirm
              whether your issue is fixed or reopen it for another repair attempt.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {awaitingVerification.map((issue) => (
              <div key={issue.id} className="space-y-2 rounded-2xl border border-slate-200/80 bg-white/90 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-xs">
                      {issue.id}
                    </Badge>
                    <span className="text-sm font-semibold text-[#142B50]">
                      {issue.title}
                    </span>
                  </div>
                  <Link
                    to={`/track?code=${encodeURIComponent(issue.id)}`}
                    className="text-xs font-semibold text-[#2864EF] hover:underline"
                  >
                    View full ticket
                  </Link>
                </div>
                <StudentVerificationCard
                  issue={issue}
                  onVerified={async (decision) => {
                    setFeedbackBanner({
                      tone: decision === 'FIXED' ? 'success' : 'reopened',
                      message:
                        decision === 'FIXED'
                          ? `Thank you — ${issue.id} has been verified and marked as Closed.`
                          : `${issue.id} has been reopened and returned to the maintenance team.`,
                    })
                    await Promise.all([loadIssues(), loadNotifications()])
                  }}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <Card className="cf-card-3d">
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Bell className="size-4 text-[#2864EF]" />
                Notifications
                {unreadCount > 0 ? (
                  <Badge className="bg-cyan-600 text-white">{unreadCount} unread</Badge>
                ) : null}
              </CardTitle>
              <CardDescription>
                Persistent resolution updates and reopening confirmations.
              </CardDescription>
            </div>
            {unreadCount > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  await api.markAllNotificationsRead()
                  await loadNotifications()
                }}
              >
                <CheckCheck className="size-3.5" />
                Mark all read
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent>
          {notifications.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No notifications yet. When maintenance staff mark your complaint
              resolved, it will appear here for confirmation.
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {notifications.slice(0, 6).map((notif) => {
                const isReopened =
                  notif.type === 'COMPLAINT_REOPENED_CONFIRMATION'
                return (
                  <div
                    key={notif.id}
                    className={cn(
                      'flex flex-col justify-between rounded-2xl border p-4 transition-colors',
                      !notif.isRead
                        ? isReopened
                          ? 'border-orange-200 bg-orange-50/55'
                          : 'border-cyan-200 bg-cyan-50/55'
                        : 'border-slate-200/80 bg-[#F7F8FC]/70',
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {!notif.isRead ? (
                            <span
                              className={cn(
                                'size-2 rounded-full',
                                isReopened ? 'bg-orange-500' : 'bg-cyan-500',
                              )}
                            />
                          ) : null}
                          <Badge variant="outline" className="font-mono text-[0.68rem]">
                            {notif.issue.id}
                          </Badge>
                          <StatusBadge status={notif.issue.status} />
                        </div>
                        {!notif.isRead ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await api.markNotificationRead(notif.id)
                              await loadNotifications()
                            }}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[0.68rem] font-semibold text-[#2864EF] hover:bg-white"
                          >
                            <Check className="size-3" />
                            Mark read
                          </button>
                        ) : null}
                      </div>

                      <p className="mt-2 text-sm font-semibold text-[#142B50]">
                        {notif.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {notif.message}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-[0.7rem] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3" />
                        {notif.issue.location}
                      </span>
                      <div className="flex items-center gap-3">
                        {notif.issue.resolvedAt ? (
                          <span>
                            Resolved: {formatDateTime(notif.issue.resolvedAt)}
                          </span>
                        ) : null}
                        <Link
                          to={`/track?code=${encodeURIComponent(notif.issue.id)}`}
                          className="font-semibold text-[#2864EF] hover:underline"
                        >
                          Open →
                        </Link>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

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
            <IssueCardsSkeleton count={4} />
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
              className="group flex items-start gap-3 rounded-xl border border-slate-200/80 bg-[#F7F8FC] p-4 transition-all hover:border-cyan-300/80 hover:bg-cyan-50/40"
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
              className="group flex items-start gap-3 rounded-xl border border-slate-200/80 bg-[#F7F8FC] p-4 transition-all hover:border-cyan-300/80 hover:bg-cyan-50/40"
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
                      issue.status === 'Closed'
                        ? 'bg-emerald-500'
                        : issue.status === 'Awaiting Student Confirmation'
                          ? 'bg-cyan-500'
                          : issue.status === 'Reopened'
                            ? 'bg-orange-500'
                            : issue.status === 'In progress'
                              ? 'bg-primary'
                              : 'bg-blue-500',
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
