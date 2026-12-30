import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Bell,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FilterX,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  RotateCcw,
  Search,
  Wrench,
} from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import EmptyState from '@/components/EmptyState'
import {
  IssueCardsSkeleton,
  IssueListSkeleton,
  TableRowsSkeleton,
} from '@/components/DashboardSkeletons'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAuth } from '@/context/AuthContext'
import type {
  CommentDto,
  DashboardDto,
  IssueDetailDto,
  IssueDto,
  IssueEventDto,
  IssueStatus,
  NotificationDto,
  Priority,
} from '@/lib/api-types'
import { formatDate, formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  BeforeAfterPhotos,
  ResolutionProofPicker,
} from '@/components/BeforeAfterPhotos'
import { ApiError, api, NOTIFICATIONS_UPDATED_EVENT } from '@/services/api'

type StatusFilter = IssueStatus | 'All'
type PriorityFilter = Priority | 'All'
type SortValue = 'newest' | 'oldest'

const statusFilters: StatusFilter[] = [
  'All',
  'Open',
  'In progress',
  'Awaiting Student Confirmation',
  'Reopened',
  'Closed',
]
const priorityFilters: PriorityFilter[] = ['All', 'Low', 'Medium', 'High', 'Urgent']
const PAGE_SIZE = 100
const MAX_PAGES = 10

const selectClassName =
  'h-9 w-full rounded-lg border border-[#34445F] bg-[#1C2942] px-3 text-sm text-[#F8FAFC] shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-[#4338CA] focus-visible:ring-3 focus-visible:ring-[#4338CA]/20'

function isHighPriority(priority: Priority): boolean {
  return priority === 'High' || priority === 'Urgent'
}

function allowedNextStatuses(status: IssueStatus): IssueStatus[] {
  switch (status) {
    case 'Open':
      return ['In progress', 'Awaiting Student Confirmation']
    case 'In progress':
      return ['Awaiting Student Confirmation', 'Open']
    case 'Reopened':
      return ['In progress', 'Awaiting Student Confirmation']
    case 'Awaiting Student Confirmation':
    case 'Closed':
      return []
  }
}

async function fetchAllIssues(params: {
  status?: IssueStatus
  priority?: Priority
  q?: string
  sort?: SortValue
}): Promise<IssueDto[]> {
  const collected: IssueDto[] = []
  let page = 1
  let totalPages = 1

  do {
    const result = await api.listIssues({
      ...params,
      page,
      limit: PAGE_SIZE,
    })
    collected.push(...result.items)
    totalPages = result.meta.totalPages
    page += 1
  } while (page <= totalPages && page <= MAX_PAGES)

  return collected
}

function matchesLocalSearch(issue: IssueDto, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true

  return [issue.id, issue.title, issue.location, issue.description, issue.category]
    .join(' ')
    .toLowerCase()
    .includes(needle)
}

function localUpdated(issue: IssueDto): string {
  return formatDateTime(issue.updatedAt)
}

export default function StaffDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const issueFromQuery = searchParams.get('issue')

  const [dashboard, setDashboard] = useState<DashboardDto | null>(null)
  const [dashboardError, setDashboardError] = useState<string | null>(null)
  const [dashboardLoading, setDashboardLoading] = useState(true)

  const [issues, setIssues] = useState<IssueDto[]>([])
  const [issuesError, setIssuesError] = useState<string | null>(null)
  const [issuesLoading, setIssuesLoading] = useState(true)

  const [notifications, setNotifications] = useState<NotificationDto[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [busyNotifId, setBusyNotifId] = useState<string | null>(null)
  const [markingAllNotifs, setMarkingAllNotifs] = useState(false)

  const [status, setStatus] = useState<StatusFilter>('All')
  const [priority, setPriority] = useState<PriorityFilter>('All')
  const [sort, setSort] = useState<SortValue>('newest')
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')

  const [prevIssueFromQuery, setPrevIssueFromQuery] = useState<string | null>(issueFromQuery)
  const [selectedId, setSelectedId] = useState<string | null>(issueFromQuery)
  const [selectedIssue, setSelectedIssue] = useState<IssueDetailDto | null>(null)
  const [history, setHistory] = useState<IssueEventDto[]>([])
  const [comments, setComments] = useState<CommentDto[]>([])
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)

  if (issueFromQuery !== prevIssueFromQuery) {
    setPrevIssueFromQuery(issueFromQuery)
    if (issueFromQuery) {
      setSelectedId(issueFromQuery)
    }
  }

  const [nextStatus, setNextStatus] = useState<IssueStatus | ''>('')
  const [resolutionPhoto, setResolutionPhoto] = useState<File | null>(null)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [statusError, setStatusError] = useState<string | null>(null)

  const [commentBody, setCommentBody] = useState('')
  const [commentInternal, setCommentInternal] = useState(false)
  const [commenting, setCommenting] = useState(false)
  const [commentError, setCommentError] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim())
    }, 250)
    return () => window.clearTimeout(timer)
  }, [query])

  const loadDashboard = useCallback(async () => {
    setDashboardLoading(true)
    setDashboardError(null)
    try {
      const data = await api.getDashboard()
      setDashboard(data)
    } catch (cause) {
      setDashboard(null)
      setDashboardError(
        cause instanceof ApiError
          ? cause.message
          : 'Unable to load dashboard statistics.',
      )
    } finally {
      setDashboardLoading(false)
    }
  }, [])

  const loadIssues = useCallback(async () => {
    setIssuesLoading(true)
    setIssuesError(null)
    try {
      const data = await fetchAllIssues({
        status: status === 'All' ? undefined : status,
        priority: priority === 'All' ? undefined : priority,
        q: debouncedQuery || undefined,
        sort,
      })
      setIssues(data)
    } catch (cause) {
      setIssues([])
      setIssuesError(
        cause instanceof ApiError
          ? cause.message
          : 'Unable to load assigned complaints.',
      )
    } finally {
      setIssuesLoading(false)
    }
  }, [status, priority, sort, debouncedQuery])

  const loadDetail = useCallback(async (idOrCode: string) => {
    setDetailLoading(true)
    setDetailError(null)
    try {
      const [issue, issueHistory, issueComments] = await Promise.all([
        api.getIssue(idOrCode),
        api.getIssueHistory(idOrCode),
        api.listComments(idOrCode),
      ])
      setSelectedIssue(issue)
      setHistory(issueHistory)
      setComments(issueComments)
      setNextStatus('')
      setResolutionPhoto(null)
    } catch (cause) {
      setSelectedIssue(null)
      setHistory([])
      setComments([])
      setDetailError(
        cause instanceof ApiError
          ? cause.message
          : 'Unable to load complaint details.',
      )
    } finally {
      setDetailLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    void api
      .getDashboard()
      .then((data) => {
        if (cancelled) return
        setDashboard(data)
        setDashboardError(null)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setDashboard(null)
        setDashboardError(
          cause instanceof ApiError
            ? cause.message
            : 'Unable to load dashboard statistics.',
        )
      })
      .finally(() => {
        if (!cancelled) setDashboardLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    void fetchAllIssues({
      status: status === 'All' ? undefined : status,
      priority: priority === 'All' ? undefined : priority,
      q: debouncedQuery || undefined,
      sort,
    })
      .then((data) => {
        if (cancelled) return
        setIssues(data)
        setIssuesError(null)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setIssues([])
        setIssuesError(
          cause instanceof ApiError
            ? cause.message
            : 'Unable to load assigned complaints.',
        )
      })
      .finally(() => {
        if (!cancelled) setIssuesLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [status, priority, sort, debouncedQuery])

  const refreshAll = useCallback(async () => {
    await Promise.all([loadDashboard(), loadIssues()])
  }, [loadDashboard, loadIssues])

  const closeDetail = useCallback(() => {
    setSelectedId(null)
    setSelectedIssue(null)
    setHistory([])
    setComments([])
    setDetailError(null)
    setStatusError(null)
    setCommentError(null)
    setNextStatus('')
    setResolutionPhoto(null)
  }, [])

  useEffect(() => {
    if (!selectedId) return
    let cancelled = false
    void Promise.all([
      api.getIssue(selectedId),
      api.getIssueHistory(selectedId),
      api.listComments(selectedId),
    ])
      .then(([issue, issueHistory, issueComments]) => {
        if (cancelled) return
        setSelectedIssue(issue)
        setHistory(issueHistory)
        setComments(issueComments)
        setDetailError(null)
        setNextStatus('')
        setResolutionPhoto(null)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setSelectedIssue(null)
        setHistory([])
        setComments([])
        setDetailError(
          cause instanceof ApiError
            ? cause.message
            : 'Unable to load complaint details.',
        )
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedId])

  const visibleIssues = useMemo(
    () => issues.filter((issue) => matchesLocalSearch(issue, query)),
    [issues, query],
  )

  const counts = dashboard?.counts ?? {
    total: 0,
    open: 0,
    inProgress: 0,
    awaitingConfirmation: 0,
    reopened: 0,
    closed: 0,
    resolved: 0,
  }
  const reopenedCount =
    counts.reopened ?? issues.filter((issue) => issue.status === 'Reopened').length
  const awaitingCount =
    counts.awaitingConfirmation ??
    issues.filter((issue) => issue.status === 'Awaiting Student Confirmation').length
  const closedCount = counts.closed ?? counts.resolved
  const pendingAttention = issues.filter(
    (issue) =>
      (issue.status === 'Open' ||
        issue.status === 'In progress' ||
        issue.status === 'Reopened') &&
      isHighPriority(issue.priority),
  )

  const [todayLabel] = useState(() =>
    new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date()),
  )

  const staffName = user?.fullName?.trim() || user?.displayName?.trim() || 'Staff'

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId)
    element?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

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
  const recentAssigned = [...issues]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, 5)

  const completion = counts.total ? Math.round((counts.resolved / counts.total) * 100) : 0
  const statusChoices = selectedIssue ? allowedNextStatuses(selectedIssue.status) : []

  const resetFilters = () => {
    setStatus('All')
    setPriority('All')
    setSort('newest')
    setQuery('')
  }

  const handleClaimTask = async () => {
    if (!selectedIssue) return
    setUpdatingStatus(true)
    setStatusError(null)
    try {
      await api.claimIssue(selectedIssue.id)
      await Promise.all([loadDetail(selectedIssue.id), loadDashboard(), loadIssues()])
    } catch (cause) {
      setStatusError(
        cause instanceof ApiError
          ? cause.message
          : 'Unable to claim this complaint.',
      )
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleStatusUpdate = async () => {
    if (!selectedIssue || !nextStatus) return
    if (!window.confirm(`Change ${selectedIssue.id} from ${selectedIssue.status} to ${nextStatus}?`)) return

    setUpdatingStatus(true)
    setStatusError(null)
    try {
      await api.updateIssue(
        selectedIssue.id,
        { status: nextStatus },
        nextStatus === 'Awaiting Student Confirmation' ? resolutionPhoto : null,
      )
      setResolutionPhoto(null)
      await Promise.all([loadDetail(selectedIssue.id), loadDashboard(), loadIssues()])
    } catch (cause) {
      setStatusError(
        cause instanceof ApiError
          ? cause.message
          : 'Unable to update complaint status.',
      )
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleAddComment = async () => {
    if (!selectedIssue) return
    const body = commentBody.trim()
    if (!body) {
      setCommentError('Enter a progress update before sending.')
      return
    }

    setCommenting(true)
    setCommentError(null)
    try {
      await api.addComment(selectedIssue.id, { body, isInternal: commentInternal })
      setCommentBody('')
      setCommentInternal(false)
      await loadDetail(selectedIssue.id)
    } catch (cause) {
      setCommentError(
        cause instanceof ApiError
          ? cause.message
          : 'Unable to add comment.',
      )
    } finally {
      setCommenting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={user?.team ? `${user.team.name} · Maintenance staff` : 'Maintenance operations'}
        title={`Welcome back, ${staffName}`}
        description="Manage assigned maintenance requests and track your work."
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
              onClick={() => void refreshAll()}
              disabled={dashboardLoading || issuesLoading}
            >
              {dashboardLoading || issuesLoading ? <Loader2 className="animate-spin" /> : <RefreshCw />}
              Refresh
            </Button>
          </div>
        }
      />

      {dashboardError ? (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <div className="space-y-2">
            <p className="text-xs leading-relaxed">{dashboardError}</p>
            <Button variant="outline" size="sm" onClick={() => void loadDashboard()}>Retry</Button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard className="h-full" label="Assigned Complaints" value={counts.total} hint="Accessible to you" icon={ClipboardList} tone="primary" />
        <StatCard className="h-full" label="Pending Tasks" value={counts.open} hint="Open / not started" icon={Clock3} tone="amber" />
        <StatCard className="h-full" label="In Progress" value={counts.inProgress} hint="Active repairs" icon={Wrench} tone="violet" />
        <StatCard className="h-full" label="Awaiting Confirmation" value={awaitingCount} hint="Student sign-off" icon={Bell} tone="cyan" />
        <StatCard className="h-full" label="Reopened Complaints" value={reopenedCount} hint="Needs another fix" icon={RotateCcw} tone="rose" />
        <StatCard className="h-full" label="Resolved Complaints" value={closedCount} hint="Student verified" icon={CheckCircle2} tone="emerald" />
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold text-[#F8FAFC]">Quick actions</CardTitle>
          <CardDescription className="text-[#A7B4CA]">
            Direct shortcuts to filter your assigned tasks and check maintenance notifications.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => {
              setStatus('All')
              scrollToSection('staff-tasks-section')
            }}
            className="group flex items-center gap-3 rounded-xl border border-[#34445F] bg-[#1C2942] p-3.5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3B82F6]/45 hover:shadow-[0_6px_18px_rgba(67,56,202,0.08)]"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#202F4B] text-[#F8FAFC] ring-1 ring-[#34445F]">
              <ClipboardList className="size-4" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#F8FAFC]">View All Assigned</p>
              <p className="truncate text-[0.68rem] text-[#A7B4CA]">{counts.total} total</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatus('Open')
              scrollToSection('staff-tasks-section')
            }}
            className="group flex items-center gap-3 rounded-xl border border-[#34445F] bg-[#1C2942] p-3.5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F59E0B]/40 hover:shadow-[0_6px_18px_rgba(217,119,6,0.08)]"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#202F4B] text-[#F8FAFC] ring-1 ring-[#34445F]">
              <Clock3 className="size-4" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#F8FAFC]">View Pending Tasks</p>
              <p className="truncate text-[0.68rem] text-[#A7B4CA]">{counts.open} pending</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatus('In progress')
              scrollToSection('staff-tasks-section')
            }}
            className="group flex items-center gap-3 rounded-xl border border-[#34445F] bg-[#1C2942] p-3.5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8B5CF6]/40 hover:shadow-[0_6px_18px_rgba(124,58,237,0.08)]"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#202F4B] text-[#F8FAFC] ring-1 ring-[#34445F]">
              <Wrench className="size-4" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#F8FAFC]">View In-Progress Tasks</p>
              <p className="truncate text-[0.68rem] text-[#A7B4CA]">{counts.inProgress} active</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/notifications')}
            className="group flex items-center gap-3 rounded-xl border border-[#34445F] bg-[#1C2942] p-3.5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#22D3EE]/40 hover:shadow-[0_6px_18px_rgba(25,184,201,0.08)]"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#202F4B] text-[#F8FAFC] ring-1 ring-[#34445F]">
              <Bell className="size-4" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#F8FAFC]">View Notifications</p>
              <p className="truncate text-[0.68rem] text-[#A7B4CA]">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </p>
            </div>
          </button>
        </CardContent>
      </Card>

      {notifications.length > 0 ? (
        <Card className="border-[#34445F] border-l-4 border-l-[#D97706] bg-[#1C2942] shadow-[0_4px_20px_rgba(23,37,84,0.06)]">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#F8FAFC]">
                  <Bell className="size-4 text-[#F8FAFC]" />
                  Team Notifications
                  {unreadCount > 0 ? (
                    <Badge className="bg-[#D97706] text-white">{unreadCount} unread</Badge>
                  ) : null}
                </CardTitle>
                <CardDescription className="text-[#A7B4CA]">
                  New task assignments, student reopenings, and confirmation updates.
                </CardDescription>
              </div>
              {unreadCount > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={markingAllNotifs}
                  onClick={async () => {
                    setMarkingAllNotifs(true)
                    try {
                      await api.markAllNotificationsRead()
                    } finally {
                      setMarkingAllNotifs(false)
                    }
                  }}
                >
                  {markingAllNotifs ? <Loader2 className="size-3.5 animate-spin" /> : <CheckCheck className="size-3.5" />}
                  Mark all read
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="grid gap-2.5 md:grid-cols-2">
            {notifications.slice(0, 4).map((notif) => (
              <div
                key={notif.id}
                className={cn(
                  'flex flex-col justify-between rounded-xl border bg-[#1C2942] p-3.5 shadow-[0_2px_10px_rgba(23,37,84,0.04)]',
                  !notif.isRead
                    ? notif.type === 'COMPLAINT_REOPENED_STAFF'
                      ? 'border-[#F59E0B]/40 border-l-4 border-l-[#D97706]'
                      : 'border-[#3B82F6]/45 border-l-4 border-l-[#4338CA]'
                    : 'border-[#34445F]',
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="border-[#34445F] bg-[#202F4B] font-mono text-[0.68rem] font-semibold text-[#4338CA]">
                        {notif.issue.id}
                      </Badge>
                      <StatusBadge status={notif.issue.status} />
                    </div>
                    {!notif.isRead ? (
                      <button
                        type="button"
                        disabled={busyNotifId === notif.id}
                        onClick={async () => {
                          setBusyNotifId(notif.id)
                          try {
                            await api.markNotificationRead(notif.id)
                          } finally {
                            setBusyNotifId(null)
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[0.68rem] font-semibold text-[#4338CA] hover:underline disabled:opacity-50"
                      >
                        <Check className="size-3" />
                        Mark read
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-[#F8FAFC]">{notif.title}</p>
                  <p className="mt-0.5 text-xs text-[#A7B4CA]">{notif.message}</p>
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[0.7rem] text-[#A7B4CA]">
                  <span>{notif.issue.location}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!notif.isRead) {
                        await api.markNotificationRead(notif.id)
                      }
                      setDetailLoading(true)
                      setSelectedId(notif.issue.id)
                    }}
                    className="font-semibold text-[#4338CA] hover:underline"
                  >
                    Inspect complaint →
                  </button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Work Summary & Recent Activity (2-column layout matching AdminDashboard) */}
      <div className="grid items-stretch gap-4 lg:grid-cols-2">
        <Card className="h-full">
          <CardHeader>
            <CardTitle>Work summary</CardTitle>
            <CardDescription>Progress and pending work across accessible complaints.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="font-semibold text-[#F8FAFC]">Completion</span>
                <span className="text-xs font-semibold tabular-nums text-[#A7B4CA]">{completion}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#202F4B]">
                <div className="h-full rounded-full bg-[#16A34A] transition-all duration-300" style={{ width: `${completion}%` }} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#34445F] bg-[#202F4B] p-3">
                <p className="text-xs font-semibold text-[#F8FAFC]">Pending</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-[#4338CA]">{counts.open}</p>
              </div>
              <div className="rounded-xl border border-[#34445F] bg-[#202F4B] p-3">
                <p className="text-xs font-semibold text-[#F8FAFC]">In Progress</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-[#7C3AED]">{counts.inProgress}</p>
              </div>
              <div className="rounded-xl border border-[#34445F] bg-[#202F4B] p-3">
                <p className="text-xs font-semibold text-[#F8FAFC]">Awaiting Confirm</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-[#22D3EE]">{awaitingCount}</p>
              </div>
              <div className="rounded-xl border border-[#34445F] bg-[#202F4B] p-3">
                <p className="text-xs font-semibold text-[#F8FAFC]">High / Urgent</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-rose-600">{pendingAttention.length}</p>
              </div>
            </div>
            <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 p-3 text-xs">
              <p className="font-semibold text-[#FCD34D]">
                Priority attention: {pendingAttention.length}
              </p>
              <p className="mt-0.5 text-[#FCD34D]/90">
                High or urgent complaints that are still open, in progress, or reopened.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest updates on your assigned and team complaints.</CardDescription>
          </CardHeader>
          <CardContent>
            {issuesLoading ? (
              <IssueListSkeleton rows={4} />
            ) : recentAssigned.length === 0 ? (
              <EmptyState icon={ClipboardList} title="No activity yet" description="New assignments and status changes will appear here." />
            ) : (
              <div className="space-y-2.5">
                {recentAssigned.map((issue) => (
                  <button
                    key={issue.id}
                    type="button"
                    onClick={() => { setDetailLoading(true); setSelectedId(issue.id) }}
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
                        <p className="truncate text-sm font-semibold text-[#F8FAFC]">{issue.id} · {issue.title}</p>
                        <p className="truncate text-xs text-[#A7B4CA]">{issue.location} · {localUpdated(issue)}</p>
                      </div>
                    </div>
                    <StatusBadge status={issue.status} className="shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* My Assigned Tasks (Matching AdminDashboard Complaint management table) */}
      <Card id="staff-tasks-section">
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>My assigned tasks</CardTitle>
              <CardDescription>Search, filter, and manage complaints assigned to you or your team.</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={resetFilters}><FilterX /> Reset filters</Button>
          </div>

          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
            <div className="relative xl:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#F8FAFC]" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search ticket, title, building, room…"
                className="h-9 pl-8"
                aria-label="Search complaints"
              />
            </div>
            <select value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)} className={selectClassName} aria-label="Filter by status">
              {statusFilters.map((value) => <option key={value} value={value}>{value === 'All' ? 'All statuses' : value}</option>)}
            </select>
            <select value={priority} onChange={(event) => setPriority(event.target.value as PriorityFilter)} className={selectClassName} aria-label="Filter by priority">
              {priorityFilters.map((value) => <option key={value} value={value}>{value === 'All' ? 'All priorities' : value}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="staff-sort" className="text-xs text-[#A7B4CA]">Sort</label>
            <select id="staff-sort" value={sort} onChange={(event) => setSort(event.target.value as SortValue)} className={cn(selectClassName, 'w-40')} aria-label="Sort complaints">
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>
          </div>
        </CardHeader>

        <CardContent>
          {issuesError ? (
            <div role="alert" className="mb-4 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <div className="space-y-2">
                <p className="text-xs leading-relaxed">{issuesError}</p>
                <Button variant="outline" size="sm" onClick={() => void loadIssues()}>Retry</Button>
              </div>
            </div>
          ) : null}

          {issuesLoading ? (
            <>
              <div className="hidden md:block">
                <TableRowsSkeleton rows={5} columns={6} />
              </div>
              <div className="md:hidden">
                <IssueCardsSkeleton count={3} />
              </div>
            </>
          ) : visibleIssues.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No tasks found"
              description={issues.length === 0 ? 'No complaints are currently assigned or accessible to you.' : 'No tasks match the current search or filters.'}
              action={<Button variant="outline" size="sm" onClick={resetFilters}>Reset filters</Button>}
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
                        <TableCell><PriorityBadge priority={issue.priority} /></TableCell>
                        <TableCell><StatusBadge status={issue.status} /></TableCell>
                        <TableCell className="text-xs text-[#94A3B8]">{localUpdated(issue)}</TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setDetailLoading(true)
                              setSelectedId(issue.id)
                            }}
                          >
                            View details
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="grid gap-3 md:hidden">
                {visibleIssues.map((issue) => (
                  <IssueCard
                    key={issue.id}
                    issue={{ ...issue, updated: localUpdated(issue) }}
                    className={cn(
                      isHighPriority(issue.priority) &&
                        issue.status !== 'Closed' &&
                        'ring-1 ring-rose-300/60',
                    )}
                    action={
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => {
                          setDetailLoading(true)
                          setSelectedId(issue.id)
                        }}
                      >
                        View details
                      </Button>
                    }
                  />
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={selectedId !== null} onOpenChange={(open) => { if (!open) closeDetail() }}>
        <DialogContent className="cf-complaint-detail max-h-[90vh] overflow-y-auto border-[#34445F] bg-[#1E2B4A] text-[#FFFFFF] [&_[data-slot=card]]:bg-[#1E2B4A] [&_option]:bg-[#151F35] [&_option]:text-[#F8FAFC] sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{selectedIssue?.id ?? selectedId ?? 'Complaint details'}</DialogTitle>
            <DialogDescription>Complaint details, status updates, and activity.</DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Loading complaint…</div>
          ) : detailError ? (
            <div role="alert" className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <p className="text-xs">{detailError}</p>
              <Button variant="outline" size="sm" onClick={() => selectedId && void loadDetail(selectedId)}>Retry</Button>
            </div>
          ) : selectedIssue ? (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
              <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="font-mono">{selectedIssue.id}</Badge>
                  <StatusBadge status={selectedIssue.status} />
                  <PriorityBadge priority={selectedIssue.priority} />
                  <Badge variant="outline">{selectedIssue.category}</Badge>
                  {selectedIssue.status === 'Reopened' || (selectedIssue.reopenCount ?? 0) > 0 ? (
                    <Badge variant="outline" className="gap-1 border-orange-200 bg-orange-50 text-orange-800">
                      <RotateCcw className="size-3" />
                      Reopened by Student
                    </Badge>
                  ) : null}
                </div>

                {selectedIssue.status === 'Reopened' || selectedIssue.previousResolvedAt ? (
                  <div className="rounded-xl border border-[#F97316]/35 bg-[#151F35] p-3 text-xs text-[#FDBA74]">
                    <p className="font-semibold">
                      Reopened by Student{selectedIssue.reopenCount ? ` (${selectedIssue.reopenCount}×)` : ''}
                    </p>
                    <p className="mt-1 text-[#FDBA74]/90">
                      {selectedIssue.reopenedAt
                        ? `Reopened on ${formatDateTime(selectedIssue.reopenedAt)}. `
                        : ''}
                      {selectedIssue.previousResolvedAt
                        ? `Previous resolution attempt${selectedIssue.previousResolvedByName ? ` by ${selectedIssue.previousResolvedByName}` : ''} on ${formatDateTime(selectedIssue.previousResolvedAt)}.`
                        : ''}
                    </p>
                  </div>
                ) : null}

                <div>
                  <h3 className="text-base font-semibold">{selectedIssue.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{selectedIssue.description}</p>
                </div>

                <div className="grid gap-2 text-xs sm:grid-cols-2">
                  <div className="rounded-lg border border-[#34445F] bg-[#151F35] p-2.5"><p className="text-muted-foreground">Location</p><p className="font-medium">{selectedIssue.location}</p></div>
                  <div className="rounded-lg border border-[#34445F] bg-[#151F35] p-2.5"><p className="text-muted-foreground">Building / room</p><p className="font-medium">{selectedIssue.building}{selectedIssue.roomNumber ? ` · ${selectedIssue.roomNumber}` : ''}</p></div>
                  <div className="rounded-lg border border-[#34445F] bg-[#151F35] p-2.5"><p className="text-muted-foreground">Category</p><p className="font-medium">{selectedIssue.category}</p></div>
                  <div className="rounded-lg border border-[#34445F] bg-[#151F35] p-2.5"><p className="text-muted-foreground">Current status</p><p className="font-medium">{selectedIssue.status}</p></div>
                  <div className="rounded-lg border border-[#34445F] bg-[#151F35] p-2.5"><p className="text-muted-foreground">Assigned team</p><p className="font-medium">{selectedIssue.assignee}</p></div>
                  <div className="rounded-lg border border-[#34445F] bg-[#151F35] p-2.5"><p className="text-muted-foreground">Assigned staff</p><p className="font-medium">{selectedIssue.assignedStaffName ?? 'Unassigned'}</p></div>
                  <div className="rounded-lg border border-[#34445F] bg-[#151F35] p-2.5"><p className="text-muted-foreground">Reported</p><p className="font-medium">{formatDateTime(selectedIssue.createdAt)}</p></div>
                  <div className="rounded-lg border border-[#34445F] bg-[#151F35] p-2.5"><p className="text-muted-foreground">Updated</p><p className="font-medium">{formatDateTime(selectedIssue.updatedAt)}</p></div>
                  <div className="rounded-lg border border-[#34445F] bg-[#151F35] p-2.5 sm:col-span-2"><p className="text-muted-foreground">Due</p><p className="font-medium">{selectedIssue.dueAt ? formatDate(selectedIssue.dueAt) : (selectedIssue.due ?? 'No due date')}</p></div>
                </div>

                <BeforeAfterPhotos
                  issueId={selectedIssue.id}
                  imageUrl={selectedIssue.imageUrl}
                  resolutionImageUrl={selectedIssue.resolutionImageUrl}
                  previousResolutionImageUrl={selectedIssue.previousResolutionImageUrl}
                />

                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">Status history</h4>
                  {history.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No history recorded.</p>
                  ) : (
                    <div className="space-y-2">
                      {history.map((event) => (
                        <div key={event.id} className="rounded-lg border border-[#34445F] bg-[#151F35] p-2.5 text-xs">
                          <p className="font-medium">{event.type.replace(/_/g, ' ')}</p>
                          <p className="text-muted-foreground">{event.note ?? '—'}</p>
                          <p className="mt-1 text-[0.7rem] text-muted-foreground">{formatDateTime(event.createdAt)}{event.actorName ? ` · ${event.actorName}` : ''}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">Comments and activity</h4>
                  {comments.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No comments yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {comments.map((comment) => (
                        <div key={comment.id} className="rounded-lg border border-[#34445F] bg-[#151F35] p-2.5 text-xs">
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <span className="font-medium">{comment.author.fullName}</span>
                            <Badge variant="outline">{comment.author.role}</Badge>
                            {comment.isInternal ? <Badge variant="secondary">Internal</Badge> : null}
                          </div>
                          <p className="text-muted-foreground">{comment.body}</p>
                          <p className="mt-1 text-[0.7rem] text-muted-foreground">{formatDateTime(comment.createdAt)}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                {user?.role === 'staff' &&
                !selectedIssue.assignedStaffId &&
                selectedIssue.status !== 'Closed' &&
                selectedIssue.status !== 'Awaiting Student Confirmation' ? (
                  <Card className="border-[#22D3EE]/40 border-l-4 border-l-[#0891B2] bg-[#1C2942]">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Accept task</CardTitle>
                      <CardDescription>
                        Claim this team complaint to assign it to yourself and start work.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button
                        type="button"
                        onClick={() => void handleClaimTask()}
                        disabled={updatingStatus}
                        className="cf-btn-primary w-full"
                      >
                        {updatingStatus ? <Loader2 className="size-4 animate-spin" /> : null}
                        Accept & start task
                      </Button>
                    </CardContent>
                  </Card>
                ) : null}

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Update status</CardTitle>
                    <CardDescription>Only backend-allowed transitions are available.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-xs text-muted-foreground">Current: <span className="font-medium text-foreground">{selectedIssue.status}</span></p>
                    <select
                      value={nextStatus}
                      onChange={(event) => {
                        const value = event.target.value as IssueStatus | ''
                        setNextStatus(value)
                        if (value !== 'Awaiting Student Confirmation') {
                          setResolutionPhoto(null)
                        }
                      }}
                      className={selectClassName}
                      aria-label="Select next status"
                      disabled={statusChoices.length === 0}
                    >
                      <option value="">{statusChoices.length === 0 ? 'No transitions available' : 'Select new status'}</option>
                      {statusChoices.map((value) => (
                        <option key={value} value={value}>
                          {value === 'Awaiting Student Confirmation'
                            ? 'Mark Resolved (Awaiting Student Confirmation)'
                            : value}
                        </option>
                      ))}
                    </select>
                    {nextStatus === 'Awaiting Student Confirmation' ? (
                      <ResolutionProofPicker
                        file={resolutionPhoto}
                        onChange={setResolutionPhoto}
                        disabled={updatingStatus}
                      />
                    ) : null}
                    {selectedIssue.status === 'Awaiting Student Confirmation' ? (
                      <p className="text-xs text-[#67E8F9]">
                        Waiting for the original student to confirm whether this issue is fixed or reopen it.
                      </p>
                    ) : null}
                    {statusError ? <p role="alert" className="text-xs text-destructive">{statusError}</p> : null}
                    <Button className="w-full" onClick={() => void handleStatusUpdate()} disabled={!nextStatus || updatingStatus}>
                      {updatingStatus ? <Loader2 className="animate-spin" /> : <CheckCircle2 />} Save status
                    </Button>
                    <p className="text-[0.7rem] text-muted-foreground">
                      Confirmed changes refresh the complaint, dashboard counts, and complaint list automatically.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Add progress update</CardTitle>
                    <CardDescription>Post a comment. Internal notes are visible to staff and admins only.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <textarea
                      value={commentBody}
                      onChange={(event) => setCommentBody(event.target.value)}
                      rows={4}
                      maxLength={2000}
                      className="w-full rounded-lg border border-[#3A4A67] bg-[#1C2942] px-3 py-2 text-sm text-[#FFFFFF] caret-[#FFFFFF] shadow-xs outline-none placeholder:text-[#A7B4CA] focus-visible:border-[#4338CA] focus-visible:ring-3 focus-visible:ring-[#4338CA]/20"
                      placeholder="Describe progress, findings, or next steps…"
                    />
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={commentInternal}
                        onChange={(event) => setCommentInternal(event.target.checked)}
                        className="size-4 rounded border-input accent-primary"
                      />
                      Internal note
                    </label>
                    {commentError ? <p role="alert" className="text-xs text-destructive">{commentError}</p> : null}
                    <Button variant="outline" className="w-full" onClick={() => void handleAddComment()} disabled={commenting}>
                      {commenting ? <Loader2 className="animate-spin" /> : <MessageSquarePlus />} Add update
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Assignment</CardTitle>
                    <CardDescription>Assignment is managed by administrators.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    <div className="rounded-lg border border-[#34445F] bg-[#151F35] p-2.5"><p className="text-muted-foreground">Team</p><p className="font-medium">{selectedIssue.assignee}</p></div>
                    <div className="rounded-lg border border-[#34445F] bg-[#151F35] p-2.5"><p className="text-muted-foreground">Staff member</p><p className="font-medium">{selectedIssue.assignedStaffName ?? 'Unassigned'}</p></div>
                    <p className="text-muted-foreground">If this complaint needs reassignment, contact an administrator.</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : null}

          <DialogFooter className="border-[#34445F] bg-[#151F35]" showCloseButton />
        </DialogContent>
      </Dialog>
    </div>
  )
}
