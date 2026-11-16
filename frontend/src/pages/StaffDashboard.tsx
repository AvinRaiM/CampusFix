import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FilterX,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Search,
  Timer,
  Wrench,
} from 'lucide-react'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/context/AuthContext'
import type {
  CommentDto,
  DashboardDto,
  IssueDetailDto,
  IssueDto,
  IssueEventDto,
  IssueStatus,
  Priority,
} from '@/lib/api-types'
import { formatDate, formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ApiError, api, resolveAssetUrl } from '@/services/api'

type StatusFilter = IssueStatus | 'All'
type PriorityFilter = Priority | 'All'
type SortValue = 'newest' | 'oldest'

const statusFilters: StatusFilter[] = ['All', 'Open', 'In progress', 'Resolved']
const priorityFilters: PriorityFilter[] = ['All', 'Low', 'Medium', 'High', 'Urgent']
const PAGE_SIZE = 100
const MAX_PAGES = 10

const selectClassName =
  'h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

function isHighPriority(priority: Priority): boolean {
  return priority === 'High' || priority === 'Urgent'
}

function allowedNextStatuses(status: IssueStatus): IssueStatus[] {
  switch (status) {
    case 'Open':
      return ['In progress', 'Resolved']
    case 'In progress':
      return ['Resolved', 'Open']
    case 'Resolved':
      return ['Open']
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

  return [issue.id, issue.title, issue.location, issue.description, issue.reportedBy, issue.category]
    .join(' ')
    .toLowerCase()
    .includes(needle)
}

function localUpdated(issue: IssueDto): string {
  return formatDateTime(issue.updatedAt)
}

export default function StaffDashboard() {
  const { user } = useAuth()

  const [dashboard, setDashboard] = useState<DashboardDto | null>(null)
  const [dashboardError, setDashboardError] = useState<string | null>(null)
  const [dashboardLoading, setDashboardLoading] = useState(true)

  const [issues, setIssues] = useState<IssueDto[]>([])
  const [issuesError, setIssuesError] = useState<string | null>(null)
  const [issuesLoading, setIssuesLoading] = useState(true)

  const [status, setStatus] = useState<StatusFilter>('All')
  const [priority, setPriority] = useState<PriorityFilter>('All')
  const [sort, setSort] = useState<SortValue>('newest')
  const [query, setQuery] = useState('')

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedIssue, setSelectedIssue] = useState<IssueDetailDto | null>(null)
  const [history, setHistory] = useState<IssueEventDto[]>([])
  const [comments, setComments] = useState<CommentDto[]>([])
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)

  const [nextStatus, setNextStatus] = useState<IssueStatus | ''>('')
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [statusError, setStatusError] = useState<string | null>(null)

  const [commentBody, setCommentBody] = useState('')
  const [commentInternal, setCommentInternal] = useState(false)
  const [commenting, setCommenting] = useState(false)
  const [commentError, setCommentError] = useState<string | null>(null)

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
        q: query.trim() || undefined,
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
  }, [status, priority, sort, query])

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
    void loadDashboard()
  }, [loadDashboard])

  useEffect(() => {
    void loadIssues()
  }, [loadIssues])

  const refreshAll = useCallback(async () => {
    await Promise.all([loadDashboard(), loadIssues()])
  }, [loadDashboard, loadIssues])

  useEffect(() => {
    if (!selectedId) {
      setSelectedIssue(null)
      setHistory([])
      setComments([])
      setDetailError(null)
      setStatusError(null)
      setCommentError(null)
      setNextStatus('')
      return
    }
    void loadDetail(selectedId)
  }, [selectedId, loadDetail])

  const visibleIssues = useMemo(
    () => issues.filter((issue) => matchesLocalSearch(issue, query)),
    [issues, query],
  )

  const counts = dashboard?.counts ?? { total: 0, open: 0, inProgress: 0, resolved: 0 }
  const highPriorityCount = issues.filter((issue) => isHighPriority(issue.priority)).length
  const pendingAttention = issues.filter(
    (issue) =>
      (issue.status === 'Open' || issue.status === 'In progress') &&
      isHighPriority(issue.priority),
  )
  const recentAssigned = [...issues]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, 5)

  const completion = counts.total ? Math.round((counts.resolved / counts.total) * 100) : 0
  const selectedPhotoUrl = resolveAssetUrl(selectedIssue?.imageUrl)
  const statusChoices = selectedIssue ? allowedNextStatuses(selectedIssue.status) : []

  const resetFilters = () => {
    setStatus('All')
    setPriority('All')
    setSort('newest')
    setQuery('')
  }

  const handleStatusUpdate = async () => {
    if (!selectedIssue || !nextStatus) return
    if (!window.confirm(`Change ${selectedIssue.id} from ${selectedIssue.status} to ${nextStatus}?`)) return

    setUpdatingStatus(true)
    setStatusError(null)
    try {
      await api.updateIssue(selectedIssue.id, { status: nextStatus })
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
        eyebrow={user?.team ? `${user.team.name} · staff` : 'Staff workspace'}
        title="Staff dashboard"
        description="Live complaints assigned to you or your team, with real status updates and activity."
        demo={false}
        actions={
          <Button
            variant="outline"
            onClick={() => void refreshAll()}
            disabled={dashboardLoading || issuesLoading}
          >
            {dashboardLoading || issuesLoading ? <Loader2 className="animate-spin" /> : <RefreshCw />}
            Refresh
          </Button>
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Assigned complaints" value={counts.total} hint="Accessible to you" icon={ClipboardList} tone="primary" />
        <StatCard label="Pending" value={counts.open} hint="Open / not started" icon={Clock3} tone="amber" />
        <StatCard label="In progress" value={counts.inProgress} hint="Being worked on" icon={Timer} tone="violet" />
        <StatCard label="Resolved" value={counts.resolved} hint="Completed fixes" icon={CheckCircle2} tone="emerald" />
        <StatCard label="High priority" value={highPriorityCount} hint="High and urgent" icon={Wrench} tone="rose" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>Assigned complaints</CardTitle>
                <CardDescription>Search, filter, and sort complaints you are authorized to access.</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={resetFilters}><FilterX /> Reset</Button>
            </div>

            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
              <div className="relative xl:col-span-2">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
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
              <label htmlFor="staff-sort" className="text-xs text-muted-foreground">Sort</label>
              <select id="staff-sort" value={sort} onChange={(event) => setSort(event.target.value as SortValue)} className={cn(selectClassName, 'w-40')} aria-label="Sort complaints">
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
              </select>
            </div>
          </CardHeader>

          <CardContent>
            {issuesError ? (
              <div role="alert" className="mb-4 space-y-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-sm text-destructive">
                <p className="text-xs leading-relaxed">{issuesError}</p>
                <Button variant="outline" size="sm" onClick={() => void loadIssues()}>Retry</Button>
              </div>
            ) : null}

            {issuesLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Loading assigned complaints…</div>
            ) : visibleIssues.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No complaints found"
                description={issues.length === 0 ? 'No complaints are currently assigned or accessible to you.' : 'No complaints match the current search or filters.'}
                action={<Button variant="outline" size="sm" onClick={resetFilters}>Reset filters</Button>}
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {visibleIssues.map((issue) => (
                  <IssueCard
                    key={issue.id}
                    issue={{ ...issue, updated: localUpdated(issue) }}
                    className={cn(
                      isHighPriority(issue.priority) &&
                        issue.status !== 'Resolved' &&
                        'ring-1 ring-rose-300/60 dark:ring-rose-900/50',
                    )}
                    action={
                      <Button variant="outline" size="sm" className="w-full" onClick={() => setSelectedId(issue.id)}>
                        Open details
                      </Button>
                    }
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Work summary</CardTitle>
              <CardDescription>Progress and pending work across accessible complaints.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium">Completion</span>
                  <span className="text-xs tabular-nums text-muted-foreground">{completion}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${completion}%` }} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { label: 'Open', value: counts.open },
                  { label: 'Active', value: counts.inProgress },
                  { label: 'Done', value: counts.resolved },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border bg-muted/20 p-2">
                    <p className="text-lg font-semibold tabular-nums">{item.value}</p>
                    <p className="text-[0.65rem] uppercase text-muted-foreground">{item.label}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border border-amber-200/70 bg-amber-50/40 p-2.5 text-xs dark:border-amber-900/40 dark:bg-amber-950/20">
                <p className="font-medium text-amber-900 dark:text-amber-200">
                  Priority attention: {pendingAttention.length}
                </p>
                <p className="mt-0.5 text-amber-800/90 dark:text-amber-200/80">
                  High or urgent complaints that are still open or in progress.
                </p>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Status changes are saved through the API and respect backend permissions and transition rules.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recently assigned</CardTitle>
              <CardDescription>Most recently updated accessible complaints.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {issuesLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Loading…</div>
              ) : recentAssigned.length === 0 ? (
                <p className="text-xs text-muted-foreground">No accessible complaints yet.</p>
              ) : (
                recentAssigned.map((issue) => (
                  <button key={issue.id} type="button" onClick={() => setSelectedId(issue.id)} className="w-full rounded-lg border p-2.5 text-left transition-colors hover:bg-muted/40">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium">{issue.id} · {issue.title}</span>
                      <StatusBadge status={issue.status} />
                    </div>
                    <p className="mt-1 truncate text-[0.7rem] text-muted-foreground">{issue.location} · {localUpdated(issue)}</p>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent activity</CardTitle>
              <CardDescription>Latest updates on accessible complaints.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {issuesLoading ? (
                <p className="text-xs text-muted-foreground">Loading activity…</p>
              ) : recentAssigned.length === 0 ? (
                <p className="text-xs leading-relaxed text-muted-foreground">New assignments and status changes will appear here.</p>
              ) : (
                recentAssigned.slice(0, 4).map((issue) => (
                  <div key={issue.id} className="flex items-start gap-2.5">
                    <span className={cn('mt-1.5 size-1.5 shrink-0 rounded-full', issue.status === 'Resolved' ? 'bg-emerald-500' : issue.status === 'In progress' ? 'bg-primary' : 'bg-amber-500')} />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium">{issue.title}</p>
                      <p className="text-[0.7rem] text-muted-foreground">{issue.status} · {localUpdated(issue)}</p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={selectedId !== null} onOpenChange={(open) => { if (!open) setSelectedId(null) }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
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
                </div>

                <div>
                  <h3 className="text-base font-semibold">{selectedIssue.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{selectedIssue.description}</p>
                </div>

                <div className="grid gap-2 text-xs sm:grid-cols-2">
                  <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Location</p><p className="font-medium">{selectedIssue.location}</p></div>
                  <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Building / room</p><p className="font-medium">{selectedIssue.building}{selectedIssue.roomNumber ? ` · ${selectedIssue.roomNumber}` : ''}</p></div>
                  <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Reporter</p><p className="font-medium">{selectedIssue.reportedBy}</p></div>
                  <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Current status</p><p className="font-medium">{selectedIssue.status}</p></div>
                  <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Assigned team</p><p className="font-medium">{selectedIssue.assignee}</p></div>
                  <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Assigned staff</p><p className="font-medium">{selectedIssue.assignedStaffName ?? 'Unassigned'}</p></div>
                  <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Created</p><p className="font-medium">{formatDateTime(selectedIssue.createdAt)}</p></div>
                  <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Updated</p><p className="font-medium">{formatDateTime(selectedIssue.updatedAt)}</p></div>
                  <div className="rounded-lg border p-2.5 sm:col-span-2"><p className="text-muted-foreground">Due</p><p className="font-medium">{selectedIssue.dueAt ? formatDate(selectedIssue.dueAt) : (selectedIssue.due ?? 'No due date')}</p></div>
                </div>

                {selectedPhotoUrl ? (
                  <a href={selectedPhotoUrl} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border">
                    <img src={selectedPhotoUrl} alt={`Complaint ${selectedIssue.id} photo`} className="max-h-72 w-full object-cover" loading="lazy" />
                  </a>
                ) : (
                  <div className="rounded-lg border border-dashed p-4 text-xs text-muted-foreground">No photograph uploaded for this complaint.</div>
                )}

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
                  <h4 className="text-sm font-semibold">Comments and activity</h4>
                  {comments.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No comments yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {comments.map((comment) => (
                        <div key={comment.id} className="rounded-lg border p-2.5 text-xs">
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
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Update status</CardTitle>
                    <CardDescription>Only backend-allowed transitions are available.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-xs text-muted-foreground">Current: <span className="font-medium text-foreground">{selectedIssue.status}</span></p>
                    <select
                      value={nextStatus}
                      onChange={(event) => setNextStatus(event.target.value as IssueStatus | '')}
                      className={selectClassName}
                      aria-label="Select next status"
                      disabled={statusChoices.length === 0}
                    >
                      <option value="">{statusChoices.length === 0 ? 'No transitions available' : 'Select new status'}</option>
                      {statusChoices.map((value) => <option key={value} value={value}>{value}</option>)}
                    </select>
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
                      className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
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
                    <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Team</p><p className="font-medium">{selectedIssue.assignee}</p></div>
                    <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Staff member</p><p className="font-medium">{selectedIssue.assignedStaffName ?? 'Unassigned'}</p></div>
                    <p className="text-muted-foreground">If this complaint needs reassignment, contact an administrator.</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : null}

          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>
    </div>
  )
}
