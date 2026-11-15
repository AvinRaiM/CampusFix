import { useState } from 'react'
import type { FormEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock3,
  MapPin,
  Search,
  SearchX,
  ShieldQuestion,
  UserRound,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import EmptyState from '@/components/EmptyState'
import PageHeader from '@/components/PageHeader'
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
import type { IssueStatus } from '@/lib/demo-issues'
import { demoIssues } from '@/lib/demo-issues'
import { cn } from '@/lib/utils'

type StageState = 'done' | 'current' | 'pending'

type Stage = {
  title: string
  description: string
  timestamp: string
  icon: LucideIcon
  state: StageState
}

const stageTemplate: Omit<Stage, 'state'>[] = [
  {
    title: 'Reported',
    description: 'Ticket created and queued for review',
    timestamp: 'Mar 12 · 09:14',
    icon: ClipboardList,
  },
  {
    title: 'Assigned',
    description: 'Routed to the electrical team',
    timestamp: 'Mar 12 · 10:02',
    icon: UserRound,
  },
  {
    title: 'In progress',
    description: 'Technician on site',
    timestamp: 'Mar 12 · 11:30',
    icon: Wrench,
  },
  {
    title: 'Resolved',
    description: 'Fix confirmed and ticket closed',
    timestamp: 'Pending confirmation',
    icon: CheckCircle2,
  },
]

const statusStageIndex: Record<IssueStatus, number> = {
  Open: 0,
  'In progress': 2,
  Resolved: 3,
}

const exampleTickets = ['CF-1042', 'CF-1041', 'CF-1012']

export default function TrackIssue() {
  const [query, setQuery] = useState('CF-1042')
  const [activeId, setActiveId] = useState('CF-1042')

  const issue = demoIssues.find(
    (item) => item.id.toLowerCase() === activeId.trim().toLowerCase(),
  )

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setActiveId(query.trim())
  }

  const loadTicket = (id: string) => {
    setQuery(id)
    setActiveId(id)
  }

  const stages: Stage[] = stageTemplate.map((stage, index) => {
    let state: StageState = 'pending'

    if (issue) {
      const currentIndex = statusStageIndex[issue.status]
      if (index < currentIndex || issue.status === 'Resolved') state = 'done'
      else if (index === currentIndex) state = 'current'
    }

    return {
      ...stage,
      state,
      timestamp:
        issue && index === 3 && issue.status === 'Resolved'
          ? `${issue.updated} · closed`
          : stage.timestamp,
    }
  })

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ticket lookup"
        title="Track an issue"
        description="Enter a ticket ID to see its summary, status timeline, and the full activity log."
      />

      <Card>
        <CardContent className="space-y-3">
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={handleSearch}
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                name="ticket"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="e.g. CF-1042"
                className="h-9 pl-9 font-mono"
                aria-label="Ticket ID"
              />
            </div>
            <Button type="submit" className="h-9">
              <Search />
              Track ticket
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Try a demo ticket:</span>
            {exampleTickets.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => loadTicket(id)}
                className={cn(
                  'rounded-full border px-2 py-0.5 font-mono text-[0.7rem] font-medium transition-colors',
                  activeId === id
                    ? 'border-primary/40 bg-primary/5 text-primary'
                    : 'hover:border-primary/40 hover:text-foreground',
                )}
              >
                {id}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {!issue ? (
        <EmptyState
          icon={SearchX}
          title={`No ticket found for “${activeId || 'empty search'}”`}
          description="Ticket lookup is simulated in this demo. Load the sample ticket to see how the status timeline works."
          action={
            <Button variant="outline" onClick={() => loadTicket('CF-1042')}>
              Load demo ticket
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
              <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-start gap-2 rounded-lg border bg-muted/20 p-2.5">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                  <div>
                    <p className="text-[0.65rem] font-semibold tracking-wider text-muted-foreground uppercase">
                      Location
                    </p>
                    <p className="text-xs">{issue.location}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2 rounded-lg border bg-muted/20 p-2.5">
                  <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" />
                  <div>
                    <p className="text-[0.65rem] font-semibold tracking-wider text-muted-foreground uppercase">
                      Reported
                    </p>
                    <p className="text-xs">Mar 12, 2026</p>
                  </div>
                </div>
                <div className="flex items-start gap-2 rounded-lg border bg-muted/20 p-2.5">
                  <Clock3 className="mt-0.5 size-4 shrink-0 text-primary" />
                  <div>
                    <p className="text-[0.65rem] font-semibold tracking-wider text-muted-foreground uppercase">
                      Last update
                    </p>
                    <p className="text-xs">{issue.updated}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2 rounded-lg border bg-muted/20 p-2.5">
                  <Wrench className="mt-0.5 size-4 shrink-0 text-primary" />
                  <div>
                    <p className="text-[0.65rem] font-semibold tracking-wider text-muted-foreground uppercase">
                      Assigned to
                    </p>
                    <p className="text-xs">{issue.assignee}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border bg-muted/30 p-3 text-sm leading-relaxed text-muted-foreground">
                {issue.description}
              </div>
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
                  Reported → Assigned → In progress → Resolved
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
                        key={stage.title}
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
                      <li key={stage.title} className="relative flex gap-3">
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
                    Every update is timestamped.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {stages
                    .filter((stage) => stage.state !== 'pending')
                    .reverse()
                    .map((stage) => {
                      const Icon = stage.icon
                      return (
                        <div key={stage.title} className="flex gap-2.5">
                          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Icon className="size-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-medium">{stage.title}</p>
                            <p className="text-[0.7rem] leading-snug text-muted-foreground">
                              {stage.description}
                            </p>
                            <p className="mt-0.5 text-[0.65rem] text-muted-foreground">
                              {stage.timestamp}
                            </p>
                          </div>
                        </div>
                      )
                    })}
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
            This is a static demo ticket. Live search and status updates arrive
            with backend integration.
          </p>
        </>
      )}
    </div>
  )
}
