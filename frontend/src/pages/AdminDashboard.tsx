import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ClipboardList,
  FilterX,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import AnalyticsChart from '@/components/AnalyticsChart'
import {
  ChartSkeleton,
  IssueListSkeleton,
  ProgressRowsSkeleton,
  TableRowsSkeleton,
} from '@/components/DashboardSkeletons'
import EmptyState from '@/components/EmptyState'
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
import type {
  CommentDto,
  DashboardDto,
  IssueCategory,
  IssueDetailDto,
  IssueDto,
  IssueEventDto,
  IssueStatus,
  Priority,
  TeamDto,
  UserDto,
} from '@/lib/api-types'
import { formatDateTime, getAccountIdentifier } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  BeforeAfterPhotos,
  ResolutionProofPicker,
} from '@/components/BeforeAfterPhotos'
import { ApiError, api } from '@/services/api'

type StatusFilter = IssueStatus | 'All'
type PriorityFilter = Priority | 'All'
type CategoryFilter = IssueCategory | 'All'
type SortValue = 'newest' | 'oldest'

const statusFilters: StatusFilter[] = [
  'All',
  'Open',
  'In progress',
  'Awaiting Student Confirmation',
  'Reopened',
  'Closed',
]

function allowedAdminStatuses(status: IssueStatus): IssueStatus[] {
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
const priorityFilters: PriorityFilter[] = ['All', 'Low', 'Medium', 'High', 'Urgent']
const categoryFilters: CategoryFilter[] = [
  'All',
  'Electrical',
  'Plumbing',
  'Furniture',
  'Cleanliness',
  'IT / Network',
  'Other',
]

const PAGE_SIZE = 100
const MAX_PAGES = 10

const selectClassName =
  'h-9 w-full rounded-lg border border-slate-200 bg-white/90 px-3 text-sm text-[#0f172a] shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50'

function isHighPriority(priority: Priority): boolean {
  return priority === 'High' || priority === 'Urgent'
}

function distribution<T extends string>(items: IssueDto[], key: (issue: IssueDto) => T) {
  const map = new Map<T, number>()
  for (const item of items) {
    const value = key(item)
    map.set(value, (map.get(value) ?? 0) + 1)
  }
  return [...map.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
}

function BarList({
  items,
  emptyLabel,
}: {
  items: { label: string; count: number }[]
  emptyLabel: string
}) {
  if (items.length === 0) {
    return <p className="text-xs text-muted-foreground">{emptyLabel}</p>
  }

  const max = Math.max(1, ...items.map((item) => item.count))

  return (
    <div className="space-y-2.5">
      {items.map((item) => (
        <div key={item.label} className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate font-medium">{item.label}</span>
            <span className="tabular-nums text-muted-foreground">{item.count}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary/80"
              style={{ width: `${(item.count / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

async function fetchAllIssues(params: {
  status?: IssueStatus
  priority?: Priority
  category?: IssueCategory
  building?: string
  q?: string
  sort?: 'newest' | 'oldest'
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

function localUpdated(issue: IssueDto): string {
  return formatDateTime(issue.updatedAt)
}

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState<DashboardDto | null>(null)
  const [dashboardError, setDashboardError] = useState<string | null>(null)
  const [dashboardLoading, setDashboardLoading] = useState(true)

  const [issues, setIssues] = useState<IssueDto[]>([])
  const [issuesError, setIssuesError] = useState<string | null>(null)
  const [issuesLoading, setIssuesLoading] = useState(true)

  const [teams, setTeams] = useState<TeamDto[]>([])
  const [teamsError, setTeamsError] = useState<string | null>(null)
  const [teamsLoading, setTeamsLoading] = useState(true)

  const [staffUsers, setStaffUsers] = useState<UserDto[]>([])
  const [staffError, setStaffError] = useState<string | null>(null)
  const [staffLoading, setStaffLoading] = useState(true)

  const [status, setStatus] = useState<StatusFilter>('All')
  const [priority, setPriority] = useState<PriorityFilter>('All')
  const [category, setCategory] = useState<CategoryFilter>('All')
  const [building, setBuilding] = useState('All')
  const [sort, setSort] = useState<SortValue>('newest')
  const [query, setQuery] = useState('')

  const [searchParams] = useSearchParams()
  const issueFromQuery = searchParams.get('issue')
  const [selectedId, setSelectedId] = useState<string | null>(issueFromQuery)
  const [selectedIssue, setSelectedIssue] = useState<IssueDetailDto | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [history, setHistory] = useState<IssueEventDto[]>([])
  const [comments, setComments] = useState<CommentDto[]>([])

  const [assignTeamId, setAssignTeamId] = useState('')
  const [assignStaffId, setAssignStaffId] = useState('')
  const [assignNote, setAssignNote] = useState('')
  const [assigning, setAssigning] = useState(false)
  const [assignError, setAssignError] = useState<string | null>(null)

  const [statusValue, setStatusValue] = useState<IssueStatus>('Open')
  const [resolutionPhoto, setResolutionPhoto] = useState<File | null>(null)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [statusError, setStatusError] = useState<string | null>(null)

  const [commentBody, setCommentBody] = useState('')
  const [commentInternal, setCommentInternal] = useState(false)
  const [commenting, setCommenting] = useState(false)
  const [commentError, setCommentError] = useState<string | null>(null)

  const [createStaffOpen, setCreateStaffOpen] = useState(false)
  const [createStaffSubmitting, setCreateStaffSubmitting] = useState(false)
  const [createStaffError, setCreateStaffError] = useState<string | null>(null)
  const [newStaff, setNewStaff] = useState({
    fullName: '',
    email: '',
    password: '',
    teamId: '',
  })

  const [editStaff, setEditStaff] = useState<UserDto | null>(null)
  const [editStaffSubmitting, setEditStaffSubmitting] = useState(false)
  const [editStaffError, setEditStaffError] = useState<string | null>(null)
  const [editStaffForm, setEditStaffForm] = useState({
    fullName: '',
    teamId: '',
    isActive: true,
  })

  const [deleteStaffTarget, setDeleteStaffTarget] = useState<UserDto | null>(null)
  const [deleteStaffSubmitting, setDeleteStaffSubmitting] = useState(false)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  )

  const [createTeamOpen, setCreateTeamOpen] = useState(false)
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false)
  const [createTeamSubmitting, setCreateTeamSubmitting] = useState(false)
  const [createTeamError, setCreateTeamError] = useState<string | null>(null)
  const [createTeamSuccess, setCreateTeamSuccess] = useState<string | null>(null)
  const [newTeam, setNewTeam] = useState({
    name: '',
    shortName: '',
    capacity: '6',
  })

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
        category: category === 'All' ? undefined : category,
        building: building === 'All' ? undefined : building,
        q: query.trim() || undefined,
        sort,
      })
      setIssues(data)
    } catch (cause) {
      setIssues([])
      setIssuesError(
        cause instanceof ApiError
          ? cause.message
          : 'Unable to load complaints.',
      )
    } finally {
      setIssuesLoading(false)
    }
  }, [status, priority, category, building, query, sort])

  const loadTeams = useCallback(async () => {
    setTeamsLoading(true)
    setTeamsError(null)
    try {
      const data = await api.listTeams()
      setTeams(data)
    } catch (cause) {
      setTeams([])
      setTeamsError(
        cause instanceof ApiError ? cause.message : 'Unable to load teams.',
      )
    } finally {
      setTeamsLoading(false)
    }
  }, [])

  const loadStaff = useCallback(async () => {
    setStaffLoading(true)
    setStaffError(null)
    try {
      const collected: UserDto[] = []
      let page = 1
      let totalPages = 1
      do {
        const result = await api.listUsers({ role: 'staff', page, limit: 100 })
        collected.push(...result.items)
        totalPages = result.meta.totalPages
        page += 1
      } while (page <= totalPages && page <= MAX_PAGES)
      setStaffUsers(collected)
    } catch (cause) {
      setStaffUsers([])
      setStaffError(
        cause instanceof ApiError
          ? cause.message
          : 'Unable to load staff accounts.',
      )
    } finally {
      setStaffLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadDashboard()
    void loadTeams()
    void loadStaff()
  }, [loadDashboard, loadTeams, loadStaff])

  useEffect(() => {
    void loadIssues()
  }, [loadIssues])

  const refreshAll = useCallback(async () => {
    await Promise.all([loadDashboard(), loadIssues(), loadTeams(), loadStaff()])
  }, [loadDashboard, loadIssues, loadTeams, loadStaff])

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
      setStatusValue(issue.status)
      setResolutionPhoto(null)
      setAssignTeamId(issue.assignedTeamId ?? '')
      setAssignStaffId(issue.assignedStaffId ?? '')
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
    if (!selectedId) {
      setSelectedIssue(null)
      setHistory([])
      setComments([])
      setDetailError(null)
      setResolutionPhoto(null)
      return
    }
    void loadDetail(selectedId)
  }, [selectedId, loadDetail])

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(
      () => setToast(null),
      toast.type === 'error' ? 5000 : 3500,
    )
    return () => window.clearTimeout(timeout)
  }, [toast])

  const buildings = useMemo(() => {
    const values = new Set(issues.map((issue) => issue.location.split(' · ')[0]).filter(Boolean))
    return ['All', ...[...values].sort()]
  }, [issues])

  const visibleIssues = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return issues
    return issues.filter((issue) => {
      return [issue.id, issue.title, issue.reportedBy, issue.location, issue.description, issue.category]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    })
  }, [issues, query])

  const counts = dashboard?.counts ?? {
    total: 0,
    open: 0,
    inProgress: 0,
    awaitingConfirmation: 0,
    reopened: 0,
    closed: 0,
    resolved: 0,
  }
  const pendingAttention = issues.filter(
    (issue) =>
      (issue.status === 'Open' ||
        issue.status === 'In progress' ||
        issue.status === 'Reopened') &&
      isHighPriority(issue.priority),
  )
  const resolutionRate = counts.total
    ? Math.round((counts.resolved / counts.total) * 100)
    : 0
  const recentIssues = [...issues]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, 5)
  const statusDistribution = [
    { label: 'Pending / Open', count: counts.open },
    { label: 'In progress', count: counts.inProgress },
    {
      label: 'Awaiting Confirmation',
      count:
        counts.awaitingConfirmation ??
        issues.filter((i) => i.status === 'Awaiting Student Confirmation').length,
    },
    {
      label: 'Reopened',
      count:
        counts.reopened ??
        issues.filter((i) => i.status === 'Reopened').length,
    },
    { label: 'Closed', count: counts.closed ?? counts.resolved },
  ]
  const priorityDistribution = distribution(issues, (issue) => issue.priority)
  const categoryDistribution = distribution(issues, (issue) => issue.category)
  const buildingDistribution = distribution(
    issues,
    (issue) => issue.location.split(' · ')[0] || 'Unknown',
  )

  const assignableStaff = teams.length > 0 && assignTeamId
    ? staffUsers.filter((user) => user.team?.id === assignTeamId && user.isActive)
    : staffUsers.filter((user) => user.isActive)

  const resetFilters = () => {
    setStatus('All')
    setPriority('All')
    setCategory('All')
    setBuilding('All')
    setSort('newest')
    setQuery('')
  }

  const handleAssign = async () => {
    if (!selectedIssue) return
    if (!assignTeamId) {
      setAssignError('Select a team to assign this complaint.')
      return
    }
    if (!window.confirm(`Assign ${selectedIssue.id} to the selected team/staff?`)) return

    setAssigning(true)
    setAssignError(null)
    try {
      await api.assignIssue(selectedIssue.id, {
        teamId: assignTeamId,
        staffId: assignStaffId || null,
        note: assignNote.trim() || undefined,
      })
      setAssignNote('')
      await Promise.all([loadDetail(selectedIssue.id), loadIssues(), loadDashboard()])
    } catch (cause) {
      setAssignError(
        cause instanceof ApiError ? cause.message : 'Unable to assign complaint.',
      )
    } finally {
      setAssigning(false)
    }
  }

  const handleStatusUpdate = async () => {
    if (!selectedIssue || statusValue === selectedIssue.status) return
    if (!window.confirm(`Change ${selectedIssue.id} status to ${statusValue}?`)) return

    setUpdatingStatus(true)
    setStatusError(null)
    try {
      await api.updateIssue(
        selectedIssue.id,
        { status: statusValue },
        statusValue === 'Awaiting Student Confirmation' ? resolutionPhoto : null,
      )
      setResolutionPhoto(null)
      await Promise.all([loadDetail(selectedIssue.id), loadIssues(), loadDashboard()])
    } catch (cause) {
      setStatusError(
        cause instanceof ApiError ? cause.message : 'Unable to update status.',
      )
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleAddComment = async () => {
    if (!selectedIssue) return
    const body = commentBody.trim()
    if (!body) {
      setCommentError('Enter a comment before sending.')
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
        cause instanceof ApiError ? cause.message : 'Unable to add comment.',
      )
    } finally {
      setCommenting(false)
    }
  }

  const handleCreateStaff = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!newStaff.teamId) {
      setCreateStaffError('Select a team for the staff account.')
      return
    }

    setCreateStaffSubmitting(true)
    setCreateStaffError(null)
    try {
      await api.createUser({
        fullName: newStaff.fullName.trim(),
        email: newStaff.email.trim().toLowerCase(),
        password: newStaff.password,
        role: 'staff',
        teamId: newStaff.teamId,
      })
      setCreateStaffOpen(false)
      setNewStaff({ fullName: '', email: '', password: '', teamId: '' })
      await Promise.all([loadStaff(), loadTeams()])
    } catch (cause) {
      setCreateStaffError(
        cause instanceof ApiError
          ? cause.message
          : 'Unable to create staff account.',
      )
    } finally {
      setCreateStaffSubmitting(false)
    }
  }

  const handleCreateTeam = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = newTeam.name.trim()
    const shortName = newTeam.shortName.trim()
    const capacityValue = Number.parseInt(newTeam.capacity, 10)

    if (name.length < 2) {
      setCreateTeamError('Team name must be at least 2 characters.')
      return
    }
    if (shortName.length < 2) {
      setCreateTeamError('Short name must be at least 2 characters.')
      return
    }
    if (!Number.isInteger(capacityValue) || capacityValue < 1 || capacityValue > 100) {
      setCreateTeamError('Capacity must be a whole number between 1 and 100.')
      return
    }
    if (teams.some((team) => team.name.trim().toLowerCase() === name.toLowerCase())) {
      setCreateTeamError('A team with this name already exists.')
      return
    }
    if (teams.some((team) => team.shortName.trim().toLowerCase() === shortName.toLowerCase())) {
      setCreateTeamError('A team with this short name already exists.')
      return
    }

    setCreateTeamSubmitting(true)
    setCreateTeamError(null)
    setCreateTeamSuccess(null)
    try {
      const created = await api.createTeam({ name, shortName, capacity: capacityValue })
      setCreateTeamOpen(false)
      setNewTeam({ name: '', shortName: '', capacity: '6' })
      setCreateTeamSuccess(`Team "${created.name}" created successfully.`)
      await loadTeams()
    } catch (cause) {
      setCreateTeamError(
        cause instanceof ApiError ? cause.message : 'Unable to create team.',
      )
    } finally {
      setCreateTeamSubmitting(false)
    }
  }

  const openEditStaff = (user: UserDto) => {
    setEditStaff(user)
    setEditStaffError(null)
    setEditStaffForm({
      fullName: user.fullName ?? '',
      teamId: user.team?.id ?? '',
      isActive: user.isActive,
    })
  }

  const handleEditStaff = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!editStaff) return
    if (!editStaffForm.teamId) {
      setEditStaffError('Staff accounts must be assigned to a team.')
      return
    }
    if (!window.confirm(`Save changes for ${editStaff.displayName}?`)) return

    setEditStaffSubmitting(true)
    setEditStaffError(null)
    try {
      await api.updateUser(editStaff.id, {
        fullName: editStaffForm.fullName.trim(),
        teamId: editStaffForm.teamId,
        isActive: editStaffForm.isActive,
      })
      setEditStaff(null)
      await Promise.all([loadStaff(), loadTeams()])
    } catch (cause) {
      setEditStaffError(
        cause instanceof ApiError ? cause.message : 'Unable to update staff account.',
      )
    } finally {
      setEditStaffSubmitting(false)
    }
  }

  const handleDeleteStaff = async () => {
    const target = deleteStaffTarget
    if (!target) return

    setDeleteStaffSubmitting(true)
    try {
      await api.deleteUser(target.id)
      setToast({
        type: 'success',
        message: `Staff account "${target.displayName}" deleted.`,
      })
      setDeleteStaffTarget(null)
      await Promise.all([loadStaff(), loadTeams(), loadIssues(), loadDashboard()])
    } catch (cause) {
      setToast({
        type: 'error',
        message:
          cause instanceof ApiError
            ? cause.message
            : 'Unable to delete staff account.',
      })
    } finally {
      setDeleteStaffSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Campus operations"
        title="Admin dashboard"
        description="Real-time complaint operations, staff visibility, and assignment controls backed by the CampusFix API."
        demo={false}
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => void refreshAll()}
              disabled={dashboardLoading || issuesLoading || teamsLoading || staffLoading}
            >
              {dashboardLoading || issuesLoading ? <Loader2 className="animate-spin" /> : <RefreshCw />}
              Refresh
            </Button>
<<<<<<< HEAD
            <Button className="cf-btn-primary" onClick={() => setWorkspaceMenuOpen(true)}>
=======
            <Button onClick={() => setWorkspaceMenuOpen(true)}>
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
              <UserPlus /> Add to Workspace
            </Button>
          </>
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard label="Total complaints" value={counts.total} hint="All visible records" icon={ClipboardList} tone="primary" />
        <StatCard label="Pending" value={counts.open} hint="Open complaints" icon={AlertCircle} tone="amber" />
        <StatCard label="In progress" value={counts.inProgress} hint="Being handled" icon={Wrench} tone="violet" />
        <StatCard label="Resolved" value={counts.resolved} hint="Closed fixes" icon={CheckCircle2} tone="emerald" />
        <StatCard label="Resolution rate" value={`${resolutionRate}%`} hint="Resolved / total" icon={CheckCircle2} tone="emerald" />
        <StatCard label="Needs attention" value={pendingAttention.length} hint="High/urgent not resolved" icon={ShieldCheck} tone="rose" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Weekly issue flow</CardTitle>
            <CardDescription>Reported versus resolved complaints over the last seven days (API aggregate).</CardDescription>
          </CardHeader>
          <CardContent>
            {dashboardLoading ? (
              <ChartSkeleton />
            ) : dashboard ? (
              <AnalyticsChart data={dashboard.weeklyActivity} />
            ) : (
              <EmptyState icon={ClipboardList} title="No dashboard data" description="Dashboard statistics are unavailable right now." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Team workload</CardTitle>
            <CardDescription>Active assignments against team capacity.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboardLoading ? (
              <ProgressRowsSkeleton rows={3} />
            ) : dashboard && dashboard.teamWorkload.length > 0 ? (
              dashboard.teamWorkload.map((team) => {
                const percent = Math.min(100, Math.round((team.assigned / Math.max(1, team.capacity)) * 100))
                return (
                  <div key={team.team}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium">{team.team}</span>
                      <span className="tabular-nums text-muted-foreground">{team.assigned}/{team.capacity}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div className={cn('h-full rounded-full', percent >= 80 ? 'bg-rose-500' : percent >= 60 ? 'bg-amber-500' : 'bg-primary')} style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                )
              })
            ) : (
              <p className="text-xs leading-relaxed text-muted-foreground">
                No team workload data yet. Teams and active assignments will appear here when they exist.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader><CardTitle>Status distribution</CardTitle><CardDescription>Based on dashboard aggregates.</CardDescription></CardHeader>
          <CardContent><BarList items={statusDistribution} emptyLabel="No complaints yet." /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Priority distribution</CardTitle><CardDescription>Computed from loaded complaints.</CardDescription></CardHeader>
          <CardContent><BarList items={priorityDistribution} emptyLabel="No priority data yet." /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Category distribution</CardTitle><CardDescription>Computed from loaded complaints.</CardDescription></CardHeader>
          <CardContent><BarList items={categoryDistribution} emptyLabel="No category data yet." /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Building statistics</CardTitle><CardDescription>Computed from complaint locations.</CardDescription></CardHeader>
          <CardContent><BarList items={buildingDistribution} emptyLabel="No building data yet." /></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Complaints requiring attention</CardTitle>
          <CardDescription>
            High or urgent complaints that are still open or in progress (real loaded records).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {issuesLoading ? (
            <IssueListSkeleton rows={3} />
          ) : pendingAttention.length === 0 ? (
            <p className="text-sm text-muted-foreground">No high-priority complaints currently require attention.</p>
          ) : (
            <div className="space-y-2">
              {pendingAttention.slice(0, 8).map((issue) => (
                <button key={issue.id} type="button" onClick={() => setSelectedId(issue.id)} className="flex w-full items-center justify-between gap-3 rounded-lg border border-rose-200/70 bg-rose-50/30 p-3 text-left transition-colors hover:bg-rose-50/50 dark:border-rose-900/40 dark:bg-rose-950/10">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{issue.id} · {issue.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{issue.location} · {localUpdated(issue)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5"><PriorityBadge priority={issue.priority} /><StatusBadge status={issue.status} /></div>
                </button>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Average resolution time and full monthly trend aggregates require additional backend/database reporting endpoints; current analytics use real dashboard aggregates and loaded complaint records.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent complaints</CardTitle>
          <CardDescription>Most recently updated records.</CardDescription>
        </CardHeader>
        <CardContent>
          {issuesLoading ? (
            <IssueListSkeleton rows={4} />
          ) : recentIssues.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No complaints yet" description="Complaints submitted by students will appear here." />
          ) : (
            <div className="space-y-2">
              {recentIssues.map((issue) => (
                <button key={issue.id} type="button" onClick={() => setSelectedId(issue.id)} className="flex w-full items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted/40">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{issue.id} · {issue.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{issue.reportedBy} · {issue.location} · {localUpdated(issue)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5"><PriorityBadge priority={issue.priority} /><StatusBadge status={issue.status} /></div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Complaint management</CardTitle>
              <CardDescription>Search, filter, sort, and open complaint details from live data.</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={resetFilters}><FilterX /> Reset filters</Button>
          </div>

          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-6">
            <div className="relative xl:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search ticket, title, USN…" className="h-9 pl-8" aria-label="Search complaints" />
            </div>
            <select value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)} className={selectClassName} aria-label="Filter status">
              {statusFilters.map((value) => <option key={value} value={value}>{value === 'All' ? 'All statuses' : value}</option>)}
            </select>
            <select value={priority} onChange={(event) => setPriority(event.target.value as PriorityFilter)} className={selectClassName} aria-label="Filter priority">
              {priorityFilters.map((value) => <option key={value} value={value}>{value === 'All' ? 'All priorities' : value}</option>)}
            </select>
            <select value={category} onChange={(event) => setCategory(event.target.value as CategoryFilter)} className={selectClassName} aria-label="Filter category">
              {categoryFilters.map((value) => <option key={value} value={value}>{value === 'All' ? 'All categories' : value}</option>)}
            </select>
            <select value={building} onChange={(event) => setBuilding(event.target.value)} className={selectClassName} aria-label="Filter building">
              {buildings.map((value) => <option key={value} value={value}>{value === 'All' ? 'All buildings' : value}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="sort" className="text-xs text-muted-foreground">Sort</label>
            <select id="sort" value={sort} onChange={(event) => setSort(event.target.value as SortValue)} className={cn(selectClassName, 'w-40')} aria-label="Sort complaints">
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
            <TableRowsSkeleton rows={5} columns={6} />
          ) : visibleIssues.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No complaints found"
              description={issues.length === 0 ? 'There are no complaints in the system yet, or none match the current view.' : 'No complaints match the current filters.'}
              action={<Button variant="outline" size="sm" onClick={resetFilters}>Reset filters</Button>}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ticket</TableHead>
                    <TableHead>Issue</TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Assigned</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleIssues.map((issue) => (
                    <TableRow key={issue.id}>
                      <TableCell className="font-mono text-xs">{issue.id}</TableCell>
                      <TableCell className="max-w-64">
                        <span className="block truncate font-medium">{issue.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">{issue.location}</span>
                      </TableCell>
                      <TableCell className="text-xs">{issue.reportedBy}</TableCell>
                      <TableCell className="text-xs">{issue.category}</TableCell>
                      <TableCell><PriorityBadge priority={issue.priority} /></TableCell>
                      <TableCell><StatusBadge status={issue.status} /></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{issue.assignee}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{localUpdated(issue)}</TableCell>
                      <TableCell><Button size="sm" variant="outline" onClick={() => setSelectedId(issue.id)}>Open</Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Staff accounts</CardTitle>
            <CardDescription>
              Existing staff accounts and active status. Create new staff from
              Add to Workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {staffError ? (
              <div role="alert" className="mb-3 space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                <p>{staffError}</p>
                <Button variant="outline" size="sm" onClick={() => void loadStaff()}>Retry</Button>
              </div>
            ) : null}
            {staffLoading ? (
              <TableRowsSkeleton rows={4} columns={4} />
            ) : staffUsers.length === 0 ? (
              <EmptyState icon={Users} title="No staff accounts" description="Staff accounts created by an administrator will appear here." />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Identifier</TableHead><TableHead>Team</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow></TableHeader>
                  <TableBody>
                    {staffUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="text-sm font-medium">{user.displayName}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{getAccountIdentifier(user)}</TableCell>
                        <TableCell className="text-xs">{user.team?.name ?? '—'}</TableCell>
                        <TableCell><Badge variant={user.isActive ? 'secondary' : 'outline'}>{user.isActive ? 'Active' : 'Inactive'}</Badge></TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button type="button" size="sm" variant="outline" onClick={() => openEditStaff(user)}>
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/20"
                              onClick={() => setDeleteStaffTarget(user)}
                              aria-label={`Delete staff account ${user.displayName}`}
                              title="Delete staff account"
                            >
                              <Trash2 className="size-4" />
                              <span className="sr-only">Delete staff account</span>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Teams</CardTitle>
            <CardDescription>
              Teams, capacity, and member counts from the API. Create new teams
              from Add to Workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {createTeamSuccess ? (
              <p className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300">
                {createTeamSuccess}
              </p>
            ) : null}
            {teamsError ? (
              <div role="alert" className="mb-3 space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                <p>{teamsError}</p>
                <Button variant="outline" size="sm" onClick={() => void loadTeams()}>Retry</Button>
              </div>
            ) : null}
            {teamsLoading ? (
              <ProgressRowsSkeleton rows={3} />
            ) : teams.length === 0 ? (
              <EmptyState icon={Building2} title="No teams yet" description="Create maintenance teams so staff accounts can be assigned correctly." />
            ) : (
              <div className="space-y-3">
                {teams.map((team) => (
                  <div key={team.id} className="rounded-lg border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">{team.name}</p>
                        <p className="text-xs text-muted-foreground">{team.shortName}</p>
                      </div>
                      <Badge variant={team.isActive ? 'secondary' : 'outline'}>{team.isActive ? 'Active' : 'Inactive'}</Badge>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">Members: {team.memberCount ?? '—'} · Capacity: {team.capacity}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={selectedId !== null} onOpenChange={(open) => { if (!open) setSelectedId(null) }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{selectedIssue?.id ?? selectedId ?? 'Complaint details'}</DialogTitle>
            <DialogDescription>Complaint details, history, comments, assignment, and status actions.</DialogDescription>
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
                  <div className="rounded-xl border border-orange-200 bg-orange-50/75 p-3 text-xs text-orange-950">
                    <p className="font-semibold">
                      Reopened by Student{selectedIssue.reopenCount ? ` (${selectedIssue.reopenCount}×)` : ''}
                    </p>
                    <p className="mt-1 text-orange-900/90">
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
                  <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Student</p><p className="font-medium">{selectedIssue.reportedBy}</p></div>
                  <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Location</p><p className="font-medium">{selectedIssue.location}</p></div>
                  <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Created</p><p className="font-medium">{formatDateTime(selectedIssue.createdAt)}</p></div>
                  <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Updated</p><p className="font-medium">{formatDateTime(selectedIssue.updatedAt)}</p></div>
                  <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Assigned team</p><p className="font-medium">{selectedIssue.assignee}</p></div>
                  <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Assigned staff</p><p className="font-medium">{selectedIssue.assignedStaffName ?? 'Unassigned'}</p></div>
                  {selectedIssue.resolvedAt ? (
                    <div className="rounded-lg border p-2.5">
                      <p className="text-muted-foreground">Marked resolved</p>
                      <p className="font-medium">
                        {formatDateTime(selectedIssue.resolvedAt)}
                        {selectedIssue.resolvedByName ? ` · ${selectedIssue.resolvedByName}` : ''}
                      </p>
                    </div>
                  ) : null}
                  {selectedIssue.confirmedAt ? (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-2.5">
                      <p className="text-emerald-700">Student confirmation</p>
                      <p className="font-medium text-emerald-900">{formatDateTime(selectedIssue.confirmedAt)}</p>
                    </div>
                  ) : null}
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
                        <div key={event.id} className="rounded-lg border p-2.5 text-xs">
                          <p className="font-medium">{event.type.replace(/_/g, ' ')}</p>
                          <p className="text-muted-foreground">{event.note ?? '—'}</p>
                          <p className="mt-1 text-[0.7rem] text-muted-foreground">{formatDateTime(event.createdAt)}{event.actorName ? ` · ${event.actorName}` : ''}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">Comments</h4>
                  {comments.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No comments yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {comments.map((comment) => (
                        <div key={comment.id} className="rounded-lg border p-2.5 text-xs">
                          <div className="mb-1 flex items-center gap-2">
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
                <Card>
                  <CardHeader><CardTitle className="text-base">Assign complaint</CardTitle><CardDescription>Uses the existing admin assignment API.</CardDescription></CardHeader>
                  <CardContent className="space-y-3">
                    <select value={assignTeamId} onChange={(event) => { setAssignTeamId(event.target.value); setAssignStaffId('') }} className={selectClassName} aria-label="Assign team">
                      <option value="">Select team</option>
                      {teams.filter((team) => team.isActive).map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                    </select>
                    <select value={assignStaffId} onChange={(event) => setAssignStaffId(event.target.value)} className={selectClassName} aria-label="Assign staff">
                      <option value="">Team only (no specific staff)</option>
                      {assignableStaff.map((user) => <option key={user.id} value={user.id}>{user.displayName}{user.team ? ` · ${user.team.shortName}` : ''}</option>)}
                    </select>
                    <Input value={assignNote} onChange={(event) => setAssignNote(event.target.value)} placeholder="Assignment note (optional)" />
                    {assignError ? <p role="alert" className="text-xs text-destructive">{assignError}</p> : null}
                    <Button className="w-full" onClick={() => void handleAssign()} disabled={assigning || teamsLoading}>
                      {assigning ? <Loader2 className="animate-spin" /> : <Users />} Assign
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Update status</CardTitle>
                    <CardDescription>
                      Closing requires original student verification; staff and admins cannot bypass confirmation.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {allowedAdminStatuses(selectedIssue.status).length === 0 ? (
                      <p className="rounded-lg border border-cyan-200/80 bg-cyan-50/50 p-2.5 text-xs text-cyan-900">
                        {selectedIssue.status === 'Awaiting Student Confirmation'
                          ? 'Awaiting Student Confirmation — only the original student can confirm closure or reopen this complaint.'
                          : 'This complaint has been verified and Closed by the student.'}
                      </p>
                    ) : (
                      <>
                        <select
                          value={statusValue}
                          onChange={(event) => {
                            const value = event.target.value as IssueStatus
                            setStatusValue(value)
                            if (value !== 'Awaiting Student Confirmation') {
                              setResolutionPhoto(null)
                            }
                          }}
                          className={selectClassName}
                          aria-label="Update status"
                        >
                          <option value={selectedIssue.status}>{selectedIssue.status} (current)</option>
                          {allowedAdminStatuses(selectedIssue.status).map((value) => (
                            <option key={value} value={value}>
                              {value === 'Awaiting Student Confirmation'
                                ? 'Mark Resolved (Awaiting Student Confirmation)'
                                : value}
                            </option>
                          ))}
                        </select>
                        {statusValue === 'Awaiting Student Confirmation' &&
                        statusValue !== selectedIssue.status ? (
                          <ResolutionProofPicker
                            file={resolutionPhoto}
                            onChange={setResolutionPhoto}
                            disabled={updatingStatus}
                          />
                        ) : null}
                        {statusError ? <p role="alert" className="text-xs text-destructive">{statusError}</p> : null}
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => void handleStatusUpdate()}
                          disabled={updatingStatus || statusValue === selectedIssue.status}
                        >
                          {updatingStatus ? <Loader2 className="animate-spin" /> : <ShieldCheck />} Save status
                        </Button>
                      </>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-base">Add comment</CardTitle><CardDescription>Post a public comment or internal note.</CardDescription></CardHeader>
                  <CardContent className="space-y-3">
                    <textarea value={commentBody} onChange={(event) => setCommentBody(event.target.value)} rows={4} maxLength={2000} className="w-full rounded-lg border border-slate-200 bg-white/90 px-3 py-2 text-sm text-[#0f172a] shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" placeholder="Write a comment…" />
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      <input type="checkbox" checked={commentInternal} onChange={(event) => setCommentInternal(event.target.checked)} className="size-4 rounded border-input accent-primary" />
                      Internal note (hidden from students)
                    </label>
                    {commentError ? <p role="alert" className="text-xs text-destructive">{commentError}</p> : null}
                    <Button variant="outline" className="w-full" onClick={() => void handleAddComment()} disabled={commenting}>
                      {commenting ? <Loader2 className="animate-spin" /> : <MessageSquarePlus />} Add comment
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : null}

          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>

      <Dialog open={workspaceMenuOpen} onOpenChange={setWorkspaceMenuOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add to Workspace</DialogTitle>
            <DialogDescription>
              Choose what you want to add. Existing staff and team management
              forms and APIs are used.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-auto justify-start gap-3 p-3 text-left"
              onClick={() => {
                setWorkspaceMenuOpen(false)
                setCreateStaffError(null)
                setCreateStaffOpen(true)
              }}
            >
              <UserPlus className="size-5 shrink-0 text-primary" />
              <span className="min-w-0">
                <span className="block text-sm font-medium">Add Staff</span>
                <span className="block text-xs font-normal text-muted-foreground">
                  Create a staff account and assign it to a team.
                </span>
              </span>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-auto justify-start gap-3 p-3 text-left"
              onClick={() => {
                setWorkspaceMenuOpen(false)
                setCreateTeamError(null)
                setCreateTeamSuccess(null)
                setCreateTeamOpen(true)
              }}
            >
              <Building2 className="size-5 shrink-0 text-primary" />
              <span className="min-w-0">
                <span className="block text-sm font-medium">Add Team</span>
                <span className="block text-xs font-normal text-muted-foreground">
                  Create a maintenance team with a name, short name, and
                  capacity.
                </span>
              </span>
            </Button>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setWorkspaceMenuOpen(false)}
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={createStaffOpen}
        onOpenChange={(open) => {
          setCreateStaffOpen(open)
          if (open) setCreateStaffError(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create staff account</DialogTitle>
            <DialogDescription>Creates a staff user via the existing admin API. Passwords are never displayed.</DialogDescription>
          </DialogHeader>
          <form className="space-y-3" onSubmit={handleCreateStaff}>
            <Input value={newStaff.fullName} onChange={(event) => setNewStaff((s) => ({ ...s, fullName: event.target.value }))} placeholder="Full name" required minLength={2} maxLength={120} />
            <Input type="email" value={newStaff.email} onChange={(event) => setNewStaff((s) => ({ ...s, email: event.target.value }))} placeholder="Staff email" required />
            <Input type="password" value={newStaff.password} onChange={(event) => setNewStaff((s) => ({ ...s, password: event.target.value }))} placeholder="Temporary password (min 8 chars)" required minLength={8} maxLength={72} />
            <div className="space-y-1.5">
              <select
                value={newStaff.teamId}
                onChange={(event) => setNewStaff((s) => ({ ...s, teamId: event.target.value }))}
                className={selectClassName}
                required
                disabled={teamsLoading}
                aria-label="Select team"
              >
                <option value="">
                  {teamsLoading ? 'Loading teams…' : 'Select team'}
                </option>
                {teams.filter((team) => team.isActive).map((team) => (
                  <option key={team.id} value={team.id}>{team.name}</option>
                ))}
              </select>
              {teamsLoading ? (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" /> Fetching teams from the server…
                </p>
              ) : null}
              {teamsError ? (
                <div role="alert" className="space-y-1 rounded-lg border border-destructive/30 bg-destructive/5 p-2 text-xs text-destructive">
                  <p>Unable to load teams: {teamsError}</p>
                  <Button type="button" variant="outline" size="sm" onClick={() => void loadTeams()}>
                    Retry loading teams
                  </Button>
                </div>
              ) : null}
              {!teamsLoading && !teamsError && teams.filter((team) => team.isActive).length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No active teams are available. Create a team in Team Management/Teams first, then try again.
                </p>
              ) : null}
            </div>
            {createStaffError ? <p role="alert" className="text-xs text-destructive">{createStaffError}</p> : null}
            <DialogFooter>
              <Button type="submit" disabled={createStaffSubmitting || teamsLoading}>{createStaffSubmitting ? <Loader2 className="animate-spin" /> : <UserPlus />} Create staff</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editStaff !== null} onOpenChange={(open) => { if (!open) setEditStaff(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit staff account</DialogTitle>
            <DialogDescription>Update supported staff details and active status.</DialogDescription>
          </DialogHeader>
          {editStaff ? (
            <form className="space-y-3" onSubmit={handleEditStaff}>
              <Input value={editStaffForm.fullName} onChange={(event) => setEditStaffForm((s) => ({ ...s, fullName: event.target.value }))} placeholder="Full name" required minLength={2} maxLength={120} />
              <select
                value={editStaffForm.teamId}
                onChange={(event) => setEditStaffForm((s) => ({ ...s, teamId: event.target.value }))}
                className={selectClassName}
                required
                disabled={teamsLoading}
              >
                <option value="">{teamsLoading ? 'Loading teams…' : 'Select team'}</option>
                {teams.filter((team) => team.isActive).map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select>
              {!teamsLoading && !teamsError && teams.filter((team) => team.isActive).length === 0 ? (
                <p className="text-xs text-muted-foreground">No active teams are available. Create a team first.</p>
              ) : null}
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={editStaffForm.isActive} onChange={(event) => setEditStaffForm((s) => ({ ...s, isActive: event.target.checked }))} className="size-4 rounded border-input accent-primary" />
                Active account
              </label>
              {editStaffError ? <p role="alert" className="text-xs text-destructive">{editStaffError}</p> : null}
              <DialogFooter>
                <Button type="submit" disabled={editStaffSubmitting || teamsLoading}>{editStaffSubmitting ? <Loader2 className="animate-spin" /> : <ShieldCheck />} Save changes</Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={createTeamOpen} onOpenChange={setCreateTeamOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create team</DialogTitle>
            <DialogDescription>Add a maintenance team so complaints and staff can be assigned correctly.</DialogDescription>
          </DialogHeader>
          <form className="space-y-3" onSubmit={handleCreateTeam}>
            <Input
              value={newTeam.name}
              onChange={(event) => setNewTeam((s) => ({ ...s, name: event.target.value }))}
              placeholder="Team name (e.g. Electrician)"
              required
              minLength={2}
              maxLength={80}
            />
            <Input
              value={newTeam.shortName}
              onChange={(event) => setNewTeam((s) => ({ ...s, shortName: event.target.value }))}
              placeholder="Short name (e.g. Elec)"
              required
              minLength={2}
              maxLength={40}
            />
            <Input
              type="number"
              value={newTeam.capacity}
              onChange={(event) => setNewTeam((s) => ({ ...s, capacity: event.target.value }))}
              placeholder="Capacity"
              min={1}
              max={100}
              required
            />
            {createTeamError ? <p role="alert" className="text-xs text-destructive">{createTeamError}</p> : null}
            <DialogFooter>
              <Button type="submit" disabled={createTeamSubmitting}>
                {createTeamSubmitting ? <Loader2 className="animate-spin" /> : <Building2 />} Create team
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleteStaffTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleteStaffSubmitting) setDeleteStaffTarget(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete staff account</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this staff account? Assigned complaints remain in their team queue and complaint history is preserved.
            </DialogDescription>
          </DialogHeader>
          {deleteStaffTarget ? (
            <div className="space-y-2 rounded-lg border bg-muted/20 p-3 text-sm">
              <p>
                <span className="text-muted-foreground">Name: </span>
                <span className="font-medium">{deleteStaffTarget.displayName}</span>
              </p>
              <p>
                <span className="text-muted-foreground">Email: </span>
                <span className="font-medium break-all">
                  {deleteStaffTarget.email ?? getAccountIdentifier(deleteStaffTarget)}
                </span>
              </p>
            </div>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteStaffTarget(null)}
              disabled={deleteStaffSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleDeleteStaff()}
              disabled={deleteStaffSubmitting}
            >
              {deleteStaffSubmitting ? <Loader2 className="animate-spin" /> : <Trash2 />}
              Confirm Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {toast ? (
        <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex max-w-sm flex-col gap-2">
          <div
            role={toast.type === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm shadow-lg',
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/90 dark:text-emerald-100'
                : 'border-destructive/30 bg-destructive/10 text-destructive dark:bg-destructive/20',
            )}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
            )}
            <p className="flex-1 text-xs leading-relaxed">{toast.message}</p>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-xs font-medium opacity-70 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              Dismiss
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
