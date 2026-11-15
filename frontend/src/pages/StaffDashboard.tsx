import { useState } from 'react'
import {
  CheckCircle2,
  ChevronRight,
  Clock3,
  MapPin,
  PlusCircle,
  Timer,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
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
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { DemoIssue, IssueStatus } from '@/lib/demo-issues'
import { countByStatus, staffAssignments, staffTeam } from '@/lib/demo-issues'
import { cn } from '@/lib/utils'

type FilterValue = IssueStatus | 'All'

const filters: FilterValue[] = ['All', 'Open', 'In progress', 'Resolved']

export default function StaffDashboard() {
  const [filter, setFilter] = useState<FilterValue>('All')
  const [selected, setSelected] = useState<DemoIssue | null>(null)

  const counts = countByStatus(staffAssignments)
  const visibleAssignments =
    filter === 'All'
      ? staffAssignments
      : staffAssignments.filter((issue) => issue.status === filter)

  const completion = counts.total
    ? Math.round((counts.resolved / counts.total) * 100)
    : 0

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${staffTeam} · today`}
        title="Staff dashboard"
        description="Your assigned tickets, priorities, and due dates. Open a task to review full details before heading on site."
        actions={
          <Button asChild variant="outline">
            <Link to="/report">
              <PlusCircle />
              Log an issue
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Assigned to you"
          value={counts.total}
          hint="Across 3 buildings"
          icon={Wrench}
          tone="primary"
          trend="Workload normal"
          trendDirection="flat"
        />
        <StatCard
          label="Pending"
          value={counts.open}
          hint="Not started yet"
          icon={Clock3}
          tone="amber"
          trend="2 high priority"
          trendDirection="down"
        />
        <StatCard
          label="In progress"
          value={counts.inProgress}
          hint="Started on site"
          icon={Timer}
          tone="violet"
          trend="On track"
          trendDirection="up"
        />
        <StatCard
          label="Completed"
          value={counts.resolved}
          hint="This week"
          icon={CheckCircle2}
          tone="emerald"
          trend="+1 this week"
          trendDirection="up"
        />
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              Assigned work
            </h2>
            <p className="text-xs text-muted-foreground">
              Sorted by urgency and due date.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {filters.map((item) => {
              const active = filter === item
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilter(item)}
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
        </div>

        {visibleAssignments.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="Nothing in this lane"
            description="All tasks in this status are clear. Switch filters to see the rest of your queue."
            action={
              <Button variant="outline" size="sm" onClick={() => setFilter('All')}>
                Show all tasks
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleAssignments.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-between"
                    onClick={() => setSelected(issue)}
                  >
                    View details
                    <ChevronRight />
                  </Button>
                }
              />
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Shift summary</CardTitle>
            <CardDescription>
              Progress on your assigned tickets for this demo shift.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="font-medium">Completion</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {completion}%
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${completion}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: 'Open', value: counts.open },
                { label: 'Active', value: counts.inProgress },
                { label: 'Done', value: counts.resolved },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border bg-muted/20 p-2">
                  <p className="text-lg font-semibold tabular-nums">
                    {item.value}
                  </p>
                  <p className="text-[0.65rem] text-muted-foreground uppercase">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              Status updates are UI-only in this demo. Once connected, changes
              here will notify the reporting student automatically.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Before you head out</CardTitle>
            <CardDescription>
              A short checklist keeps first-visit fixes on track.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {[
              'Confirm the building, floor, and room before leaving the depot.',
              'Photograph the fault and the completed repair for the ticket log.',
              'Flag safety risks immediately — do not wait for the next shift.',
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                <span className="text-muted-foreground">{item}</span>
              </div>
            ))}

            <div className="flex items-center gap-2 rounded-lg border border-dashed bg-muted/30 p-2.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" />
              Report unsafe access routes to the facilities desk before starting
              work.
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
      >
        <DialogContent className="sm:max-w-lg">
          {selected ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline" className="font-mono text-[0.7rem]">
                    {selected.id}
                  </Badge>
                  <StatusBadge status={selected.status} />
                  <PriorityBadge priority={selected.priority} />
                </div>
                <DialogTitle className="text-lg leading-snug">
                  {selected.title}
                </DialogTitle>
                <DialogDescription>{selected.description}</DialogDescription>
              </DialogHeader>

              <div className="grid gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-2">
                <div>
                  <p className="text-[0.65rem] font-semibold tracking-wider text-muted-foreground uppercase">
                    Location
                  </p>
                  <p className="mt-0.5 text-sm">{selected.location}</p>
                </div>
                <div>
                  <p className="text-[0.65rem] font-semibold tracking-wider text-muted-foreground uppercase">
                    Category
                  </p>
                  <p className="mt-0.5 text-sm">{selected.category}</p>
                </div>
                <div>
                  <p className="text-[0.65rem] font-semibold tracking-wider text-muted-foreground uppercase">
                    Reported by
                  </p>
                  <p className="mt-0.5 text-sm">{selected.reportedBy}</p>
                </div>
                <div>
                  <p className="text-[0.65rem] font-semibold tracking-wider text-muted-foreground uppercase">
                    Due
                  </p>
                  <p className="mt-0.5 text-sm">
                    {selected.due ?? 'No deadline set'}
                  </p>
                </div>
              </div>

              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Close</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button>Update status</Button>
                </DialogClose>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
