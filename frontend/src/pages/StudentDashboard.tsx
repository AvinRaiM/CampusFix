import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  Bell,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Clock3,
  MapPin,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Wrench,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import EmptyState from '@/components/EmptyState'
import { IssueCardsSkeleton, IssueListSkeleton, TableRowsSkeleton } from '@/components/DashboardSkeletons'
import IssueCard from '@/components/IssueCard'
import PageHeader from '@/components/PageHeader'
import StatCard from '@/components/StatCard'
import { PriorityBadge, StatusBadge } from '@/components/StatusBadge'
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
  const navigate = useNavigate()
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

  const fetchIssuesData = useCallback(async () => {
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

    return { collected, hidden: Math.max(0, total - collected.length) }
  }, [])

  const loadIssues = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const { collected, hidden } = await fetchIssuesData()
      setIssues(collected)
      setHiddenCount(hidden)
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
  }, [fetchIssuesData])

  useEffect(() => {
    let cancelled = false
    void fetchIssuesData()
      .then(({ collected, hidden }) => {
        if (cancelled) return
        setIssues(collected)
        setHiddenCount(hidden)
        setError(null)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setIssues([])
        setHiddenCount(0)
        setError(
          cause instanceof ApiError
            ? cause.message
            : 'Unable to load your reports right now.',
        )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [fetchIssuesData])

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

  const [todayLabel] = useState(() =>
    new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date()),
  )

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId)
    element?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // The API sends an ISO timestamp so every viewer sees their own local time,
  // matching the tracking page.
  const updatedLabel = (issue: IssueDto) => formatDateTime(issue.updatedAt)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={user?.usn ? `Student workspace · ${user.usn}` : 'Student workspace'}
        title={`Welcome back, ${firstName}`}
        description="Track your campus maintenance requests and stay updated."
        demo={false}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#34445F] bg-[#1C2942] px-3 text-xs font-medium text-[#A7B4CA] shadow-xs">
              <Calendar className="size-3.5 text-[#F8FAFC]" />
              {todayLabel}
            </span>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => navigate('/notifications')}
              className="relative h-9"
            >
              <Bell className="size-4 text-[#F8FAFC]" />
              Notifications
              {unreadCount > 0 ? (
                <Badge className="ml-0.5 bg-[#4338CA] px-1.5 py-0 text-[0.65rem] text-white">
                  {unreadCount}
                </Badge>
              ) : null}
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="h-9"
              onClick={() => void Promise.all([loadIssues(), loadNotifications()])}
              disabled={loading}
            >
              <RefreshCw className={cn(loading && 'animate-spin')} />
              Refresh
            </Button>
            <Button asChild size="lg" className="cf-btn-primary h-9">
              <Link to="/report">
                <PlusCircle />
                Report an Issue
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          className="h-full"
          label="Total Complaints"
          value={counts.total}
          hint="Your submitted reports"
          icon={ClipboardList}
          tone="primary"
        />
        <StatCard
          className="h-full"
          label="Pending Complaints"
          value={counts.open}
          hint="Waiting for triage"
          icon={Clock3}
          tone="amber"
        />
        <StatCard
          className="h-full"
          label="In Progress"
          value={counts.inProgress}
          hint="Staff working"
          icon={Wrench}
          tone="violet"
        />
        <StatCard
          className="h-full"
          label="Awaiting Confirmation"
          value={counts.awaitingConfirmation}
          hint="Verify fix"
          icon={Bell}
          tone="cyan"
        />
        <StatCard
          className="h-full"
          label="Reopened Complaints"
          value={counts.reopened}
          hint="Returned for fix"
          icon={RotateCcw}
          tone="rose"
        />
        <StatCard
          className="h-full"
          label="Resolved Complaints"
          value={counts.closed}
          hint="Confirmed fixed"
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold text-[#F8FAFC]">Quick actions</CardTitle>
          <CardDescription className="text-[#A7B4CA]">
            Direct shortcuts to submit a maintenance request, view your complaints, or check notifications.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            to="/report"
            className="group flex items-center gap-3 rounded-xl border border-[#34445F] bg-[#1C2942] p-3.5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3B82F6]/45 hover:shadow-[0_6px_18px_rgba(67,56,202,0.08)]"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#202F4B] text-[#F8FAFC] ring-1 ring-[#34445F]">
              <PlusCircle className="size-4" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#F8FAFC]">Report an Issue</p>
              <p className="truncate text-[0.68rem] text-[#A7B4CA]">Submit a new request</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => scrollToSection('student-complaints-section')}
            className="group flex items-center gap-3 rounded-xl border border-[#34445F] bg-[#1C2942] p-3.5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8B5CF6]/40 hover:shadow-[0_6px_18px_rgba(124,58,237,0.08)]"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#202F4B] text-[#F8FAFC] ring-1 ring-[#34445F]">
              <ClipboardList className="size-4" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#F8FAFC]">My Complaints</p>
              <p className="truncate text-[0.68rem] text-[#A7B4CA]">{counts.total} total</p>
            </div>
          </button>

          <Link
            to="/track"
            className="group flex items-center gap-3 rounded-xl border border-[#34445F] bg-[#1C2942] p-3.5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#22D3EE]/40 hover:shadow-[0_6px_18px_rgba(25,184,201,0.08)]"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#202F4B] text-[#F8FAFC] ring-1 ring-[#34445F]">
              <Search className="size-4" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#F8FAFC]">Track Complaint</p>
              <p className="truncate text-[0.68rem] text-[#A7B4CA]">Check status timeline</p>
            </div>
          </Link>

          <Link
            to="/notifications"
            className="group flex items-center gap-3 rounded-xl border border-[#34445F] bg-[#1C2942] p-3.5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F59E0B]/40 hover:shadow-[0_6px_18px_rgba(217,119,6,0.08)]"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#202F4B] text-[#F8FAFC] ring-1 ring-[#34445F]">
              <Bell className="size-4" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#F8FAFC]">Notifications</p>
              <p className="truncate text-[0.68rem] text-[#A7B4CA]">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </p>
            </div>
          </Link>
        </CardContent>
      </Card>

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
        <Card className="border-[#22D3EE]/40 border-l-4 border-l-[#0891B2] bg-[#1C2942] shadow-[0_4px_20px_rgba(23,37,84,0.06)]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#F8FAFC]">
              <Bell className="size-4 text-[#F8FAFC]" />
              Pending Resolution Verification ({awaitingVerification.length})
            </CardTitle>
            <CardDescription className="text-[#A7B4CA]">
              The maintenance team marked these complaints as resolved. Confirm
              whether your issue is fixed or reopen it for another repair attempt.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {awaitingVerification.map((issue) => (
              <div key={issue.id} className="space-y-2 rounded-2xl border border-[#34445F] bg-[#1C2942] p-3.5 shadow-[0_2px_10px_rgba(23,37,84,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="border-[#34445F] bg-[#202F4B] font-mono text-xs font-semibold text-[#4338CA]">
                      {issue.id}
                    </Badge>
                    <span className="text-sm font-semibold text-[#F8FAFC]">
                      {issue.title}
                    </span>
                  </div>
                  <Link
                    to={`/track?code=${encodeURIComponent(issue.id)}`}
                    className="text-xs font-semibold text-[#4338CA] hover:text-[#67E8F9] hover:underline"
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

      {/* Notifications & Recent Activity (2-column layout matching Admin & Staff) */}
      <div className="grid items-stretch gap-4 lg:grid-cols-2">
        <Card className="h-full">
          <CardHeader className="gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  Notifications
                  {unreadCount > 0 ? (
                    <Badge className="bg-[#4338CA] text-white">{unreadCount} unread</Badge>
                  ) : null}
                </CardTitle>
                <CardDescription>
                  Status updates, assignments, and resolution confirmations.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {notifications.length > 0 ? (
                  <Button asChild variant="outline" size="sm">
                    <Link to="/notifications">View all ({notifications.length})</Link>
                  </Button>
                ) : null}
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
                    <CheckCheck className="size-3.5 text-[#F8FAFC]" />
                    Mark all read
                  </Button>
                ) : null}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {notifications.length === 0 ? (
              <p className="text-xs leading-relaxed text-[#94A3B8]">
                No notifications yet. Updates when your complaints are assigned, started, or marked resolved will appear here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {notifications.slice(0, 4).map((notif) => {
                  const isReopened =
                    notif.type === 'COMPLAINT_REOPENED_CONFIRMATION'
                  return (
                    <div
                      key={notif.id}
                      className={cn(
                        'flex flex-col justify-between rounded-xl border bg-[#1C2942] p-3.5 shadow-xs transition-colors',
                        !notif.isRead
                          ? isReopened
                            ? 'border-[#F59E0B]/40 border-l-4 border-l-[#D97706]'
                            : 'border-[#3B82F6]/45 border-l-4 border-l-[#4338CA]'
                          : 'border-[#34445F]',
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {!notif.isRead ? (
                            <span
                              className={cn(
                                'size-2 rounded-full',
                                isReopened ? 'bg-[#D97706]' : 'bg-[#4338CA]',
                              )}
                            />
                          ) : null}
                          <Badge
                            variant="outline"
                            className="border-[#34445F] bg-[#202F4B] font-mono text-[0.68rem] font-semibold text-[#4338CA]"
                          >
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
                            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[0.68rem] font-semibold text-[#4338CA] transition-colors hover:bg-[#202F4B]"
                          >
                            <Check className="size-3" />
                            Mark read
                          </button>
                        ) : null}
                      </div>
                      <p className="mt-2 text-xs font-semibold text-[#F8FAFC]">{notif.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#A7B4CA]">{notif.message}</p>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#34445F] pt-2 text-[0.7rem] text-[#A7B4CA]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3 text-[#F8FAFC]" />
                          {notif.issue.location}
                        </span>
                        <Link
                          to={`/track?code=${encodeURIComponent(notif.issue.id)}`}
                          className="font-semibold text-[#4338CA] hover:text-[#67E8F9] hover:underline"
                        >
                          View details →
                        </Link>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest status updates on your submitted complaints.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <IssueListSkeleton rows={4} />
            ) : error ? (
              <p className="text-xs text-[#94A3B8]">
                Activity is unavailable while reports cannot be loaded.
              </p>
            ) : issues.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No activity yet"
                description="Submitted complaints and status updates will appear here."
              />
            ) : (
              <div className="space-y-2.5">
                {issues.slice(0, 5).map((issue) => (
                  <Link
                    key={issue.id}
                    to={`/track?code=${encodeURIComponent(issue.id)}`}
                    className="flex w-full items-start justify-between gap-3 rounded-xl border border-[#34445F] bg-[#1C2942] p-3 text-left transition-colors hover:border-[#3B82F6]/45 hover:bg-[#202F4B]/50"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={cn(
                          'mt-1.5 size-2 shrink-0 rounded-full',
                          issue.status === 'Closed'
                            ? 'bg-[#16A34A]'
                            : issue.status === 'Awaiting Student Confirmation'
                              ? 'bg-[#0891B2]'
                              : issue.status === 'Reopened'
                                ? 'bg-[#D97706]'
                                : issue.status === 'In progress'
                                  ? 'bg-[#7C3AED]'
                                  : 'bg-[#4338CA]',
                        )}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#F8FAFC]">
                          {issue.id} · {issue.title}
                        </p>
                        <p className="truncate text-xs text-[#A7B4CA]">
                          {issue.location} · {updatedLabel(issue)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={issue.status} className="shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* My Recent Complaints Table */}
      <Card id="student-complaints-section">
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle>My recent complaints</CardTitle>
              <CardDescription>
                Live maintenance requests submitted by your account.
                {hiddenCount > 0
                  ? ` Showing the ${issues.length} most recent of ${issues.length + hiddenCount}.`
                  : ''}
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/track">View All Complaints</Link>
            </Button>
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
                      ? 'border-[#4338CA] bg-[#4338CA] text-white'
                      : 'border-[#34445F] bg-[#1C2942] text-[#F8FAFC] hover:border-[#3B82F6]/45 hover:bg-[#202F4B] hover:text-[#F8FAFC]',
                  )}
                >
                  {item.label}
                  <span
                    className={cn(
                      'rounded-full px-1.5 text-[0.65rem] font-semibold tabular-nums',
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#202F4B] text-[#F8FAFC]',
                    )}
                  >
                    {filterCounts[item.value]}
                  </span>
                </button>
              )
            })}
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <>
              <div className="hidden md:block">
                <TableRowsSkeleton rows={5} columns={6} />
              </div>
              <div className="md:hidden">
                <IssueCardsSkeleton count={3} />
              </div>
            </>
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
                <Button asChild size="sm" className="cf-btn-primary">
                  <Link to="/report">
                    <PlusCircle />
                    Report an Issue
                  </Link>
                </Button>
              }
            />
          ) : visibleIssues.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No reports in this status"
              description="Try a different filter, or report a new maintenance issue to get started."
              action={
                <Button variant="outline" size="sm" onClick={() => setFilter('All')}>
                  Show all reports
                </Button>
              }
            />
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ticket</TableHead>
                      <TableHead>Issue</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Updated</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleIssues.map((issue) => (
                      <TableRow key={issue.id}>
                        <TableCell className="font-mono text-xs">{issue.id}</TableCell>
                        <TableCell className="max-w-72">
                          <span className="block truncate font-medium text-[#F8FAFC]">{issue.title}</span>
                          <span className="block truncate text-xs text-[#94A3B8]">{issue.location}</span>
                        </TableCell>
                        <TableCell className="text-xs text-[#A7B4CA]">{issue.category}</TableCell>
                        <TableCell>
                          <PriorityBadge priority={issue.priority} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={issue.status} />
                        </TableCell>
                        <TableCell className="text-xs text-[#94A3B8]">
                          {updatedLabel(issue)}
                        </TableCell>
                        <TableCell>
                          <Button asChild size="sm" variant="outline">
                            <Link to={`/track?code=${encodeURIComponent(issue.id)}`}>
                              View details
                            </Link>
                          </Button>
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
                      <Button asChild variant="outline" size="sm" className="w-full">
                        <Link to={`/track?code=${encodeURIComponent(issue.id)}`}>
                          View details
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
    </div>
  )
}
