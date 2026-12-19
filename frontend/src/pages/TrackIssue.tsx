import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock3,
  Loader2,
  MapPin,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  Search,
  SearchX,
  ShieldQuestion,
  UserRound,
  Wrench,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import EmptyState from '@/components/EmptyState'
import PageHeader from '@/components/PageHeader'
import { PriorityBadge, StatusBadge } from '@/components/StatusBadge'
import { BeforeAfterPhotos } from '@/components/BeforeAfterPhotos'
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
import { Input } from '@/components/ui/input'
import { useAuth } from '@/context/AuthContext'
import type { CommentDto, IssueDetailDto, IssueDto, IssueEventDto } from '@/lib/api-types'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ApiError, api } from '@/services/api'

type StageState = 'done' | 'current' | 'pending'

type Stage = {
  key: string
  title: string
  description: string
  timestamp: string
  icon: LucideIcon
  state: StageState
}

type LoadError = {
  message: string
  notFound: boolean
}

const stageTimestamp = (value: string | null | undefined) =>
  value ? formatDateTime(value) : 'Pending'

/** Build the four-stage progress timeline from the real issue and its events. */
function buildStages(
  issue: IssueDetailDto,
  events: IssueEventDto[],
): Stage[] {
  const assignedAt =
    events.find((event) => event.type === 'ASSIGNED')?.createdAt ?? null
  const inProgressAt =
    [...events]
      .reverse()
      .find(
        (event) =>
          (event.type === 'STATUS_CHANGED' || event.type === 'REOPENED') &&
          event.toStatus === 'In progress',
      )?.createdAt ?? null
  const resolvedAt =
    issue.status === 'Closed' || issue.status === 'Awaiting Student Confirmation'
      ? (issue.resolvedAt ??
        [...events]
          .reverse()
          .find(
            (event) =>
              event.type === 'STATUS_CHANGED' &&
              event.toStatus === 'Awaiting Student Confirmation',
          )?.createdAt ??
        null)
      : null

  const rank =
    issue.status === 'Closed'
      ? 3
      : issue.status === 'Awaiting Student Confirmation'
        ? 3
        : issue.status === 'In progress' || issue.status === 'Reopened'
          ? 2
          : assignedAt
            ? 1
            : 0
  const fullyResolved = issue.status === 'Closed'

  const stateFor = (index: number): StageState => {
    if (fullyResolved) return 'done'
    if (index < rank) return 'done'
    if (index === rank) return 'current'
    return 'pending'
  }

  return [
    {
      key: 'reported',
      title: 'Reported',
      description: 'Ticket created and queued for review',
      timestamp: stageTimestamp(issue.createdAt),
      icon: ClipboardList,
      state: stateFor(0),
    },
    {
      key: 'assigned',
      title: 'Assigned',
      description:
        rank >= 1
          ? `Routed to ${issue.assignee}`
          : 'Awaiting team assignment',
      timestamp: rank >= 1 ? stageTimestamp(assignedAt) : 'Pending',
      icon: UserRound,
      state: stateFor(1),
    },
    {
      key: 'in-progress',
      title: issue.status === 'Reopened' ? 'Reopened for repair' : 'In progress',
      description:
        issue.status === 'Reopened'
          ? 'Reopened by student — queued for another repair attempt'
          : rank >= 2
            ? 'Technician working on the repair'
            : 'Queued for a technician',
      timestamp:
        issue.status === 'Reopened'
          ? stageTimestamp(issue.reopenedAt ?? issue.updatedAt)
          : rank >= 2
            ? stageTimestamp(inProgressAt ?? issue.updatedAt)
            : 'Pending',
      icon: Wrench,
      state: stateFor(2),
    },
    {
      key: 'resolved',
      title:
        issue.status === 'Closed'
          ? 'Closed'
          : 'Awaiting Student Confirmation',
      description:
        issue.status === 'Closed'
          ? 'Confirmed fixed by student and closed'
          : issue.status === 'Awaiting Student Confirmation'
            ? 'Staff marked resolved — awaiting your confirmation'
            : 'Awaiting completion & student confirmation',
      timestamp:
        issue.status === 'Closed'
          ? stageTimestamp(issue.confirmedAt ?? resolvedAt ?? issue.updatedAt)
          : issue.status === 'Awaiting Student Confirmation'
            ? stageTimestamp(resolvedAt ?? issue.updatedAt)
            : 'Pending',
      icon: CheckCircle2,
      state: stateFor(3),
    },
  ]
}

const eventTitles: Record<IssueEventDto['type'], string> = {
  REPORTED: 'Reported',
  ASSIGNED: 'Assigned',
  STATUS_CHANGED: 'Status updated',
  PRIORITY_CHANGED: 'Priority updated',
  COMMENTED: 'Comment added',
  REOPENED: 'Reopened',
  STUDENT_CONFIRMED: 'Verified & Closed',
}

function eventIcon(type: IssueEventDto['type']): LucideIcon {
  switch (type) {
    case 'REPORTED':
      return ClipboardList
    case 'ASSIGNED':
      return UserRound
    case 'STATUS_CHANGED':
      return Wrench
    case 'PRIORITY_CHANGED':
      return Clock3
    case 'COMMENTED':
      return MessageSquare
    case 'REOPENED':
      return RefreshCw
    case 'STUDENT_CONFIRMED':
      return CheckCircle2
  }
}

function describeEvent(event: IssueEventDto): string {
  switch (event.type) {
    case 'REPORTED':
      return event.note ?? 'Ticket submitted'
    case 'ASSIGNED':
      return event.note ?? 'Assigned to a maintenance team'
    case 'STATUS_CHANGED':
      return event.fromStatus && event.toStatus
        ? `Status changed from ${event.fromStatus} to ${event.toStatus}`
        : (event.note ?? 'Status updated')
    case 'PRIORITY_CHANGED':
      return event.fromPriority && event.toPriority
        ? `Priority changed from ${event.fromPriority} to ${event.toPriority}`
        : (event.note ?? 'Priority updated')
    case 'COMMENTED':
      return event.note ?? 'New comment added'
    case 'REOPENED':
      return event.note ?? 'Ticket reopened by student'
    case 'STUDENT_CONFIRMED':
      return event.note ?? 'Student confirmed problem is fixed'
  }
}

const statusExplanations: Record<string, { title: string; detail: string }> = {
  Open: {
    title: 'Reported and waiting for action',
    detail:
      'Your complaint has been received. It may be awaiting review, assignment, or the first staff update.',
  },
  'In progress': {
    title: 'Work is underway',
    detail:
      'A maintenance team or staff member is actively handling the issue. Check recent updates for progress details.',
  },
  'Awaiting Student Confirmation': {
    title: 'Marked resolved — awaiting student confirmation',
    detail:
      'Maintenance staff marked this complaint as resolved. The reporting student must confirm whether the issue is actually fixed before it becomes Closed.',
  },
  Reopened: {
    title: 'Reopened by student',
    detail:
      'The reporting student indicated the problem was not fixed. The maintenance team has been notified for another repair attempt.',
  },
  Closed: {
    title: 'Verified and closed',
    detail:
      'The reporting student confirmed the problem was fixed and the complaint has been officially closed.',
  },
}

export default function TrackIssue() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const codeParam = (searchParams.get('code') ?? '').trim()

  const [prevCodeParam, setPrevCodeParam] = useState(codeParam)
  const [query, setQuery] = useState(codeParam)
  const [reloadTick, setReloadTick] = useState(0)
  const [verifyFeedback, setVerifyFeedback] = useState<{
    tone: 'success' | 'reopened'
    message: string
  } | null>(null)
  const [issue, setIssue] = useState<IssueDetailDto | null>(null)
  const [events, setEvents] = useState<IssueEventDto[]>([])
  const [comments, setComments] = useState<CommentDto[]>([])
  const [loading, setLoading] = useState(Boolean(codeParam))
  const [loadError, setLoadError] = useState<LoadError | null>(null)
  const [suggestions, setSuggestions] = useState<IssueDto[]>([])

  if (codeParam !== prevCodeParam) {
    setPrevCodeParam(codeParam)
    setQuery(codeParam)
    setIssue(null)
    setEvents([])
    setComments([])
    setLoadError(null)
    setLoading(Boolean(codeParam))
  }

  // Recent tickets come from the live API and are already scoped to what the
  // signed-in user is allowed to see.
  useEffect(() => {
    let cancelled = false

    api
      .listIssues({ limit: 3, sort: 'newest' })
      .then((result) => {
        if (!cancelled) setSuggestions(result.items)
      })
      .catch(() => {
        // Suggestions are a convenience; a failure here must not block lookup.
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!codeParam) return

    let cancelled = false

    const load = async () => {
      try {
        const detail = await api.trackIssue(codeParam)
        const [history, issueComments] = await Promise.all([
          api.getIssueHistory(detail.uuid),
          api.listComments(detail.uuid).catch(() => [] as CommentDto[]),
        ])
        if (cancelled) return
        setIssue(detail)
        setEvents(history)
        // Backend already filters internal comments for students.
        setComments(issueComments)
        setLoadError(null)
      } catch (cause) {
        if (cancelled) return
        setIssue(null)
        setEvents([])
        setComments([])
        setLoadError({
          message:
            cause instanceof ApiError
              ? cause.message
              : 'Unable to load this ticket right now. Please try again.',
          notFound: cause instanceof ApiError && cause.status === 404,
        })
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [codeParam, reloadTick])

  const loadTicket = (code: string) => {
    const next = code.trim()

    if (!next) {
      setSearchParams({}, { replace: true })
      return
    }

    const normalized = next.toUpperCase()
    setQuery(normalized)

    if (normalized === codeParam) setReloadTick((tick) => tick + 1)
    else setSearchParams({ code: normalized })
  }

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    loadTicket(query)
  }

  const clearSearch = () => {
    setQuery('')
    setSearchParams({}, { replace: true })
  }

  const stages = issue ? buildStages(issue, events) : []
  const activity = [...events].reverse()
  const publicComments = comments.filter((comment) => !comment.isInternal)
  const latestPublicUpdate = [...publicComments]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0]
  const statusInfo = issue ? statusExplanations[issue.status] : null

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ticket lookup"
        title="Track an issue"
        description="Enter a ticket ID to see its summary, status timeline, and the full activity log."
        demo={false}
        actions={
          <Badge
            variant="outline"
            className="border-dashed text-[0.65rem] font-medium text-muted-foreground"
          >
            Live tracking
          </Badge>
        }
      />

      <Card>
        <CardContent className="space-y-3">
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={handleSearch}
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#111827]" />
              <Input
                name="ticket"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="e.g. CF-1042"
                className="h-9 pl-9 font-mono"
                aria-label="Ticket ID"
              />
            </div>
            <Button type="submit" className="cf-btn-primary h-9" disabled={loading}>
              {loading ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Search />
              )}
              Track ticket
            </Button>
          </form>

          {suggestions.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Your recent tickets:</span>
              {suggestions.map((item) => {
                const active =
                  item.id.toLowerCase() === codeParam.toLowerCase()
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => loadTicket(item.id)}
                    className={cn(
                      'rounded-full border px-2 py-0.5 font-mono text-[0.7rem] font-medium transition-colors',
                      active
                        ? 'border-primary/40 bg-primary/5 text-primary'
                        : 'hover:border-primary/40 hover:text-foreground',
                    )}
                  >
                    {item.id}
                  </button>
                )
              })}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <Loader2 className="size-5 animate-spin text-primary" />
            <p className="text-sm font-medium">Looking up {codeParam}…</p>
            <p className="text-xs text-muted-foreground">
              Fetching the ticket and its activity history.
            </p>
          </CardContent>
        </Card>
      ) : loadError?.notFound ? (
        <EmptyState
          icon={SearchX}
          title={`No ticket found for “${codeParam}”`}
          description={loadError.message}
          action={
            <Button variant="outline" onClick={clearSearch}>
              Clear search
            </Button>
          }
        />
      ) : loadError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <AlertCircle className="size-5 text-destructive" />
            <p className="text-sm font-medium text-destructive">
              Could not load this ticket
            </p>
            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
              {loadError.message}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-1"
              onClick={() => setReloadTick((tick) => tick + 1)}
            >
              <RefreshCw />
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : !issue ? (
        <EmptyState
          icon={Search}
          title="Track a repair ticket"
          description="Enter the ticket ID from your report to see who is working on it and how far the repair has progressed."
          action={
            <Button asChild size="sm">
              <Link to="/report">
                <PlusCircle />
                Report an issue
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="outline" className="font-mono text-[0.7rem]">
                  {issue.id}
                </Badge>
                <StatusBadge status={issue.status} />
                <PriorityBadge priority={issue.priority} />
                <Badge variant="outline" className="text-[0.7rem]">
                  {issue.category}
                </Badge>
              </div>
              <CardTitle className="text-lg leading-snug md:text-xl">
                {issue.title}
              </CardTitle>
              <CardDescription>
                Reported by {issue.reportedBy} · {issue.location}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {statusInfo ? (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-3">
                  <p className="text-sm font-medium">{statusInfo.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {statusInfo.detail}
                  </p>
                </div>
              ) : null}

              <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-start gap-2 rounded-lg border border-slate-200/80 bg-[#F7F8FC] p-2.5">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                  <div>
                    <p className="text-[0.65rem] font-semibold tracking-wider text-muted-foreground uppercase">
                      Location
                    </p>
                    <p className="text-xs">{issue.location}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2 rounded-lg border border-slate-200/80 bg-[#F7F8FC] p-2.5">
                  <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" />
                  <div>
                    <p className="text-[0.65rem] font-semibold tracking-wider text-muted-foreground uppercase">
                      Reported
                    </p>
                    <p className="text-xs">{formatDateTime(issue.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2 rounded-lg border border-slate-200/80 bg-[#F7F8FC] p-2.5">
                  <Clock3 className="mt-0.5 size-4 shrink-0 text-primary" />
                  <div>
                    <p className="text-[0.65rem] font-semibold tracking-wider text-muted-foreground uppercase">
                      Last update
                    </p>
                    <p className="text-xs">{formatDateTime(issue.updatedAt)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2 rounded-lg border border-slate-200/80 bg-[#F7F8FC] p-2.5">
                  <Wrench className="mt-0.5 size-4 shrink-0 text-primary" />
                  <div>
                    <p className="text-[0.65rem] font-semibold tracking-wider text-muted-foreground uppercase">
                      Assigned to
                    </p>
                    <p className="text-xs">
                      {issue.assignedStaffName
                        ? `${issue.assignedStaffName} · ${issue.assignee}`
                        : issue.assignee}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200/80 bg-[#F7F8FC] p-3 text-sm leading-relaxed text-slate-600">
                {issue.description}
              </div>

              {latestPublicUpdate ? (
                <div className="rounded-lg border p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold">
                    <MessageSquare className="size-3.5 text-primary" />
                    Latest staff update
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {latestPublicUpdate.body}
                  </p>
                  <p className="mt-1 text-[0.7rem] text-muted-foreground">
                    {formatDateTime(latestPublicUpdate.createdAt)} ·{' '}
                    {latestPublicUpdate.author.fullName}
                  </p>
                </div>
              ) : null}

              {verifyFeedback ? (
                <div
                  role="status"
                  className={cn(
                    'rounded-xl border p-3.5 text-xs font-medium',
                    verifyFeedback.tone === 'success'
                      ? 'border-emerald-200 bg-emerald-50/80 text-emerald-800'
                      : 'border-orange-200 bg-orange-50/80 text-orange-900',
                  )}
                >
                  {verifyFeedback.message}
                </div>
              ) : null}

              {issue.status === 'Awaiting Student Confirmation' &&
              user?.role === 'student' &&
              user.id === issue.reportedById ? (
                <StudentVerificationCard
                  issue={issue}
                  onVerified={(decision) => {
                    setVerifyFeedback({
                      tone: decision === 'FIXED' ? 'success' : 'reopened',
                      message:
                        decision === 'FIXED'
                          ? 'Thank you — your resolution confirmation was saved and this complaint is now Closed.'
                          : 'This complaint has been Reopened and the maintenance team has been notified.',
                    })
                    setReloadTick((t) => t + 1)
                  }}
                />
              ) : null}

              {issue.status === 'Reopened' ? (
                <div className="rounded-lg border border-orange-200 bg-orange-50/70 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-orange-900">
                    <RefreshCw className="size-3.5 text-orange-600" />
                    Reopened by Student
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-orange-800/90">
                    Reopened{issue.reopenedAt ? ` on ${formatDateTime(issue.reopenedAt)}` : ''}.
                    {issue.previousResolvedAt
                      ? ` Previous resolution attempt: ${formatDateTime(issue.previousResolvedAt)}${issue.previousResolvedByName ? ` by ${issue.previousResolvedByName}` : ''}.`
                      : ''}
                  </p>
                </div>
              ) : null}

              {issue.status === 'Closed' ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="size-3.5" />
                    Verified Resolution Details
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-800/90 dark:text-emerald-200/90">
                    Marked resolved
                    {issue.resolvedByName ? ` by ${issue.resolvedByName}` : ''}
                    {issue.resolvedAt ? ` on ${formatDateTime(issue.resolvedAt)}` : ''}
                    {issue.confirmedAt
                      ? ` and confirmed closed by the student on ${formatDateTime(issue.confirmedAt)}.`
                      : '.'}
                  </p>
                </div>
              ) : null}

              <BeforeAfterPhotos
                issueId={issue.id}
                imageUrl={issue.imageUrl}
                resolutionImageUrl={issue.resolutionImageUrl}
                previousResolutionImageUrl={issue.previousResolutionImageUrl}
              />
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>Ticket progress</CardTitle>
                  <StatusBadge status={issue.status} />
                </div>
                <CardDescription>
                  Reported → Assigned → In progress → Awaiting Student Confirmation → Closed
                </CardDescription>
              </CardHeader>

              <CardContent>
                <ol className="hidden grid-cols-4 gap-1 md:grid">
                  {stages.map((stage, index) => {
                    const Icon = stage.icon
                    const done = stage.state === 'done'
                    const current = stage.state === 'current'
                    const lineActive =
                      stage.state === 'done' || stage.state === 'current'

                    return (
                      <li
                        key={stage.key}
                        className="relative flex flex-col items-center px-1 text-center"
                      >
                        {index < stages.length - 1 ? (
                          <span
                            className={cn(
                              'absolute top-4.5 left-[calc(50%_+_1.25rem)] h-0.5 w-[calc(100%_-_2.5rem)]',
                              lineActive ? 'bg-primary' : 'bg-border',
                            )}
                            aria-hidden="true"
                          />
                        ) : null}

                        <span
                          className={cn(
                            'relative z-10 flex size-9 items-center justify-center rounded-full ring-4 ring-background transition-colors',
                            done
                              ? 'bg-primary text-primary-foreground'
                              : current
                                ? 'bg-primary/10 text-primary ring-primary/15'
                                : 'bg-muted text-muted-foreground',
                          )}
                        >
                          <Icon className="size-4" />
                        </span>

                        <p
                          className={cn(
                            'mt-2 text-sm font-medium',
                            done || current
                              ? 'text-foreground'
                              : 'text-muted-foreground',
                          )}
                        >
                          {stage.title}
                        </p>
                        <p className="mt-0.5 text-[0.7rem] font-medium text-muted-foreground">
                          {stage.timestamp}
                        </p>
                        <p className="mt-1 text-[0.65rem] leading-snug text-muted-foreground">
                          {stage.description}
                        </p>
                      </li>
                    )
                  })}
                </ol>

                <ol className="space-y-4 md:hidden">
                  {stages.map((stage, index) => {
                    const Icon = stage.icon
                    const done = stage.state === 'done'
                    const current = stage.state === 'current'

                    return (
                      <li key={stage.key} className="relative flex gap-3">
                        <div className="flex flex-col items-center">
                          <span
                            className={cn(
                              'flex size-8 shrink-0 items-center justify-center rounded-full',
                              done
                                ? 'bg-primary text-primary-foreground'
                                : current
                                  ? 'bg-primary/10 text-primary ring-1 ring-primary/25'
                                  : 'bg-muted text-muted-foreground',
                            )}
                          >
                            {done ? (
                              <CheckCircle2 className="size-4" />
                            ) : current ? (
                              <Icon className="size-4" />
                            ) : (
                              <Circle className="size-3.5" />
                            )}
                          </span>
                          {index < stages.length - 1 ? (
                            <span
                              className={cn(
                                'mt-1 min-h-8 w-px flex-1',
                                done ? 'bg-primary' : 'bg-border',
                              )}
                              aria-hidden="true"
                            />
                          ) : null}
                        </div>

                        <div className="pb-1">
                          <p
                            className={cn(
                              'text-sm font-medium',
                              done || current
                                ? 'text-foreground'
                                : 'text-muted-foreground',
                            )}
                          >
                            {stage.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {stage.timestamp}
                          </p>
                          <p className="mt-0.5 text-[0.7rem] leading-snug text-muted-foreground">
                            {stage.description}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Activity log</CardTitle>
                  <CardDescription>
                    Status, assignment, and visible updates in chronological context.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {activity.length === 0 && publicComments.length === 0 ? (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      No activity has been recorded for this ticket yet.
                    </p>
                  ) : (
                    <>
                      {activity.map((event) => {
                        const Icon = eventIcon(event.type)
                        const summary = describeEvent(event)
                        return (
                          <div key={event.id} className="flex gap-2.5">
                            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                              <Icon className="size-3.5" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-medium">
                                {eventTitles[event.type]}
                              </p>
                              <p className="text-[0.7rem] leading-snug text-muted-foreground">
                                {summary}
                              </p>
                              {event.note && event.note !== summary ? (
                                <p className="mt-1 rounded-md border bg-muted/30 px-2 py-1 text-[0.7rem] leading-snug text-muted-foreground">
                                  {event.note}
                                </p>
                              ) : null}
                              <p className="mt-0.5 text-[0.65rem] text-muted-foreground">
                                {formatDateTime(event.createdAt)}
                                {event.actorName ? ` · ${event.actorName}` : ''}
                              </p>
                            </div>
                          </div>
                        )
                      })}
                      {publicComments.length > 0 ? (
                        <div className="border-t pt-3">
                          <p className="mb-2 text-xs font-semibold">Public updates</p>
                          <div className="space-y-2">
                            {publicComments.map((comment) => (
                              <div key={comment.id} className="rounded-lg border bg-muted/20 p-2.5">
                                <p className="text-[0.7rem] leading-relaxed text-foreground">
                                  {comment.body}
                                </p>
                                <p className="mt-1 text-[0.65rem] text-muted-foreground">
                                  {formatDateTime(comment.createdAt)} · {comment.author.fullName}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ShieldQuestion className="size-4 text-primary" />
                    Need help?
                  </CardTitle>
                  <CardDescription>
                    Something not moving on this ticket?
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
                  <p>
                    Visit the facilities desk in the Main Building, or open a
                    follow-up report referencing this ticket ID.
                  </p>
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link to="/report">
                      Report a related issue
                      <ArrowRight />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Live ticket data from CampusFix. Status, assignment, and visible
            updates appear as the maintenance team works on your report.
            Internal staff/admin notes are not shown here.
          </p>
        </>
      )}
    </div>
  )
}
