import type { LucideIcon } from 'lucide-react'
import {
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  Timer,
  Users,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import AnalyticsChart from '@/components/AnalyticsChart'
import Navbar from '@/components/Navbar'
import { StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { IssueStatus } from '@/lib/demo-issues'
import {
  countByStatus,
  demoIssues,
  teamWorkload,
  weeklyActivity,
} from '@/lib/demo-issues'

type Feature = {
  icon: LucideIcon
  title: string
  description: string
  tone: string
}

const features: Feature[] = [
  {
    icon: ClipboardList,
    title: 'One intake for every issue',
    description:
      'Students describe the problem, pick a category, and pin the exact building and room. Photos and priority keep responders informed.',
    tone: 'bg-primary/10 text-primary',
  },
  {
    icon: Timer,
    title: 'Live status, zero guesswork',
    description:
      'Every ticket moves through Reported, Assigned, In progress, and Resolved — with a timestamped history the whole campus can trust.',
    tone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  {
    icon: ShieldCheck,
    title: 'Role-aware dashboards',
    description:
      'Students follow their own reports, staff work from assigned tasks, and administrators see campus-wide volume and workload.',
    tone: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
  },
]

const steps: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Camera,
    title: 'Report',
    description:
      'Submit the issue with a photo, location, category, and how urgent it feels.',
  },
  {
    icon: Users,
    title: 'Triage',
    description:
      'An administrator reviews the report, sets the priority, and assigns the right team.',
  },
  {
    icon: Wrench,
    title: 'Repair',
    description:
      'Maintenance staff accept the task, update progress, and record what was fixed.',
  },
  {
    icon: CheckCircle2,
    title: 'Resolve',
    description:
      'The ticket closes with a full history, so recurring problems are easy to spot.',
  },
]

const statusNotes: { status: IssueStatus; note: string }[] = [
  { status: 'Open', note: 'Reported and waiting for triage' },
  { status: 'In progress', note: 'Assigned to a maintenance team' },
  { status: 'Resolved', note: 'Fixed on site and confirmed' },
]

const departments = [
  'Facilities',
  'IT Services',
  'Housekeeping',
  'Campus Security',
]

export default function Home() {
  const counts = countByStatus(demoIssues)
  const resolutionRate = Math.round((counts.resolved / counts.total) * 100)

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main>
        <section className="relative overflow-hidden border-b">
          <div
            className="bg-grid pointer-events-none absolute inset-0 opacity-40"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -top-40 right-0 size-[28rem] rounded-full bg-primary/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative mx-auto grid w-full max-w-7xl gap-14 px-4 pt-14 pb-20 md:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pt-20 lg:pb-24">
            <div>
              <Badge
                variant="outline"
                className="gap-1.5 border-primary/20 bg-primary/5 text-primary"
              >
                <Sparkles className="size-3.5" />
                Smart campus maintenance
              </Badge>

              <h1 className="mt-5 text-4xl font-semibold tracking-tight text-balance sm:text-5xl xl:text-[3.4rem] xl:leading-[1.05]">
                Campus issues,{' '}
                <span className="bg-gradient-to-r from-primary to-indigo-500 bg-clip-text text-transparent">
                  reported and resolved
                </span>{' '}
                in one place.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
                CampusFix connects students, maintenance staff, and
                administrators in one shared workflow — so broken lights, leaks,
                and damaged furniture get fixed faster.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" className="h-10 px-5">
                  <Link to="/report">
                    Report an issue
                    <ArrowRight />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-10 px-5"
                >
                  <Link to="/track">Track an issue</Link>
                </Button>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
                {[
                  'Sign in with your Student USN',
                  'Photo + location capture',
                  'Every update logged',
                ].map((item) => (
                  <span key={item} className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 text-primary" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-lg pb-6 lg:max-w-none">
              <div
                className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-primary/25 via-primary/5 to-transparent blur-2xl"
                aria-hidden="true"
              />

              <Card className="gap-0 border-border/70 py-0 shadow-2xl shadow-primary/10">
                <div className="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-rose-400" />
                    <span className="size-2 rounded-full bg-amber-400" />
                    <span className="size-2 rounded-full bg-emerald-400" />
                    <span className="ml-2 text-xs font-medium text-muted-foreground">
                      Admin overview
                    </span>
                  </div>
                  <Badge
                    variant="outline"
                    className="bg-background text-[0.6rem]"
                  >
                    Preview
                  </Badge>
                </div>

                <CardContent className="space-y-5 pt-4">
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { label: 'Total', value: counts.total, tone: 'text-foreground' },
                      {
                        label: 'Open',
                        value: counts.open,
                        tone: 'text-amber-600 dark:text-amber-400',
                      },
                      {
                        label: 'Resolved',
                        value: counts.resolved,
                        tone: 'text-emerald-600 dark:text-emerald-400',
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-lg border bg-background/60 px-3 py-2"
                      >
                        <p className="text-[0.65rem] font-medium tracking-wide text-muted-foreground uppercase">
                          {stat.label}
                        </p>
                        <p
                          className={`mt-0.5 text-xl font-semibold tabular-nums ${stat.tone}`}
                        >
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <AnalyticsChart data={weeklyActivity} />

                  <div className="space-y-2.5 border-t pt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium">
                        <BarChart3 className="size-3.5 text-primary" />
                        Team workload
                      </span>
                      <span className="text-muted-foreground">
                        {resolutionRate}% resolved
                      </span>
                    </div>
                    {teamWorkload.slice(0, 3).map((team) => (
                      <div key={team.team}>
                        <div className="mb-1 flex items-center justify-between text-[0.7rem]">
                          <span className="text-muted-foreground">{team.team}</span>
                          <span className="tabular-nums text-muted-foreground">
                            {team.assigned}/{team.capacity}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{
                              width: `${Math.round(
                                (team.assigned / team.capacity) * 100,
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <div className="animate-in fade-in-0 slide-in-from-bottom-2 absolute -bottom-2 left-2 hidden w-44 rounded-xl border bg-card p-3 shadow-lg duration-700 sm:block">
                <p className="flex items-center gap-1.5 text-[0.65rem] font-medium tracking-wide text-muted-foreground uppercase">
                  <Clock3 className="size-3" />
                  Avg. first response
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  1.8<span className="text-sm text-muted-foreground">h</span>
                </p>
                <p className="text-[0.65rem] text-emerald-600 dark:text-emerald-400">
                  ↓ 22% vs last month
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b bg-muted/30">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 md:flex-row md:items-center md:justify-between md:px-6">
            <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Built for every campus department
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {departments.map((department) => (
                <span
                  key={department}
                  className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground"
                >
                  <MapPin className="size-3.5 text-primary/70" />
                  {department}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 py-16 md:px-6 md:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              Why CampusFix
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-balance md:text-3xl">
              Built for the way campus work actually happens
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              No spreadsheets, no lost emails, no “I thought someone else
              reported it.” One workflow from report to resolution.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <Card
                  key={feature.title}
                  className="group transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/5"
                >
                  <CardHeader>
                    <span
                      className={`mb-2 flex size-11 items-center justify-center rounded-xl ring-1 ring-inset ring-black/5 transition-transform duration-200 group-hover:scale-105 dark:ring-white/10 ${feature.tone}`}
                    >
                      <Icon className="size-5" />
                    </span>
                    <CardTitle>{feature.title}</CardTitle>
                    <CardDescription className="leading-relaxed">
                      {feature.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              )
            })}
          </div>
        </section>

        <section className="border-y bg-muted/30">
          <div className="mx-auto w-full max-w-7xl px-4 py-16 md:px-6 md:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
                How it works
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-balance md:text-3xl">
                Four steps from broken to fixed
              </h2>
            </div>

            <ol className="relative mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              <span
                className="absolute top-7 right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-primary/10 via-primary/40 to-primary/10 lg:block"
                aria-hidden="true"
              />
              {steps.map((step, index) => {
                const Icon = step.icon
                return (
                  <li
                    key={step.title}
                    className="relative rounded-xl border bg-card p-5 text-center shadow-sm transition-shadow hover:shadow-md"
                  >
                    <span className="relative mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary ring-4 ring-background">
                      <Icon className="size-5" />
                      <span className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-[0.6rem] font-semibold text-primary-foreground">
                        {index + 1}
                      </span>
                    </span>
                    <p className="mt-3 text-sm font-semibold">{step.title}</p>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>

        <section className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-16 md:grid-cols-2 md:items-center md:px-6 md:py-20">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              Shared visibility
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-balance md:text-3xl">
              Everyone sees the same status
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              A report is not a private message — it becomes a tracked campus
              ticket. Students, staff, and administrators share one source of
              truth, so handoffs never lose context.
            </p>

            <ul className="mt-6 space-y-4">
              {[
                {
                  title: 'Students',
                  detail:
                    'Submit reports with location and images, then follow every status change.',
                },
                {
                  title: 'Maintenance staff',
                  detail:
                    'See assigned work, priorities, and due dates in a single task board.',
                },
                {
                  title: 'Administrators',
                  detail:
                    'Spot recurring issues, balance team workload, and measure response times.',
                },
              ].map((item) => (
                <li key={item.title} className="flex gap-3">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <CheckCircle2 className="size-3.5" />
                  </span>
                  <div>
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <Card className="border-border/70 shadow-lg shadow-primary/5">
            <CardHeader>
              <CardTitle>Status at a glance</CardTitle>
              <CardDescription>
                Three clear states — no guessing what happens next.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {statusNotes.map((item) => (
                <div
                  key={item.status}
                  className="flex items-start justify-between gap-4 rounded-lg border bg-muted/20 px-3 py-2.5"
                >
                  <div>
                    <StatusBadge status={item.status} />
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {item.note}
                    </p>
                  </div>
                </div>
              ))}

              <div className="flex items-start justify-between gap-4 rounded-lg border border-rose-200/70 bg-rose-50/60 px-3 py-2.5 dark:border-rose-500/25 dark:bg-rose-500/10">
                <div>
                  <Badge
                    variant="ghost"
                    className="gap-1.5 bg-rose-100 text-rose-700 ring-1 ring-rose-200/80 ring-inset dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/25"
                  >
                    <span className="size-1.5 rounded-full bg-rose-500" />
                    Urgent
                  </Badge>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Safety risk — escalated to security and facilities
                    immediately.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 pb-20 md:px-6">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-primary to-indigo-600 px-6 py-10 text-primary-foreground shadow-xl shadow-primary/20 md:px-10 md:py-14">
            <div
              className="bg-grid absolute inset-0 opacity-15"
              aria-hidden="true"
            />
            <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">
                  Spotted something broken?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-primary-foreground/80">
                  Start with a report. It takes less than a minute, and you can
                  track it all the way to resolved.
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  asChild
                  size="lg"
                  className="h-10 bg-background px-5 text-foreground hover:bg-background/90"
                >
                  <Link to="/report">
                    Open a report
                    <ArrowRight />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-10 border-white/30 bg-transparent px-5 text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"
                >
                  <Link to="/track">Track a ticket</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative overflow-hidden border-t border-[#16D9FF]/20 bg-[#050B2E] text-white">
        {/* Ambient navy, electric-blue, cyan, and purple glow backdrop */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 12% 18%, rgba(7, 91, 255, 0.24) 0%, transparent 45%), radial-gradient(circle at 88% 82%, rgba(138, 53, 255, 0.26) 0%, transparent 48%), radial-gradient(circle at 50% 0%, rgba(22, 217, 255, 0.12) 0%, transparent 50%), linear-gradient(160deg, #050B2E 0%, #07164A 52%, #050B2E 100%)',
          }}
          aria-hidden="true"
        />
        <div
          className="cf-preloader-grid pointer-events-none absolute inset-0 opacity-60"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#16D9FF]/70 to-transparent"
          aria-hidden="true"
        />

        <div className="relative mx-auto w-full max-w-7xl px-4 py-12 md:px-6 md:py-14">
          {/* Frosted glassmorphism container */}
          <div className="rounded-3xl border border-white/12 bg-[#07164A]/45 p-6 shadow-[0_24px_64px_rgba(5,11,46,0.65)] ring-1 ring-[#16D9FF]/15 backdrop-blur-xl sm:p-8 lg:p-10">
            <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
              <div className="space-y-4 sm:col-span-2 lg:col-span-1">
                <Link
                  to="/"
                  className="inline-block w-fit transition-transform duration-200 hover:scale-[1.02]"
                >
                  <img
                    src="/campusfix-logo.png"
                    alt="CampusFix official logo"
                    width={1536}
                    height={1024}
                    style={{
                      maskImage:
                        'radial-gradient(ellipse 50% 50% at 50% 50%, #000 72%, rgba(0, 0, 0, 0.55) 86%, transparent 99%)',
                      WebkitMaskImage:
                        'radial-gradient(ellipse 50% 50% at 50% 50%, #000 72%, rgba(0, 0, 0, 0.55) 86%, transparent 99%)',
                    }}
                    className="aspect-[3/2] h-20 w-auto object-contain drop-shadow-[0_8px_24px_rgba(7,91,255,0.28)] sm:h-24"
                  />
                </Link>

                <div className="space-y-1.5">
                  <p className="text-sm font-semibold tracking-tight text-white sm:text-base">
                    CampusFix –{' '}
                    <span className="bg-gradient-to-r from-[#16D9FF] to-[#B66BFF] bg-clip-text text-transparent">
                      Smart Campus Maintenance System
                    </span>
                  </p>
                  <p className="text-xs font-medium tracking-wide text-slate-300 sm:text-sm">
                    Making every{' '}
                    <span className="text-[#16D9FF]">classroom</span> better.
                  </p>
                </div>

                <Badge
                  variant="outline"
                  className="border-[#16D9FF]/30 bg-[#050B2E]/60 text-[0.65rem] font-medium text-[#16D9FF]"
                >
                  Connected to the CampusFix API
                </Badge>
              </div>

              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-[#16D9FF] uppercase">
                  Product
                </p>
                <ul className="mt-3.5 space-y-2.5 text-xs text-slate-300">
                  <li>
                    <Link
                      className="transition-colors hover:text-[#16D9FF]"
                      to="/report"
                    >
                      Report an issue
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="transition-colors hover:text-[#16D9FF]"
                      to="/track"
                    >
                      Track a ticket
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="transition-colors hover:text-[#16D9FF]"
                      to="/student"
                    >
                      Student dashboard
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="transition-colors hover:text-[#16D9FF]"
                      to="/admin"
                    >
                      Admin dashboard
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-[#16D9FF] uppercase">
                  Operations
                </p>
                <ul className="mt-3.5 space-y-2.5 text-xs text-slate-300">
                  <li>
                    <Link
                      className="transition-colors hover:text-[#B66BFF]"
                      to="/staff/login"
                    >
                      Staff portal
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="transition-colors hover:text-[#B66BFF]"
                      to="/admin/login"
                    >
                      Administrator portal
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="transition-colors hover:text-[#B66BFF]"
                      to="/staff"
                    >
                      Staff dashboard
                    </Link>
                  </li>
                  <li className="text-slate-400">Maintenance teams</li>
                  <li className="text-slate-400">Facilities planning</li>
                  <li className="text-slate-400">Campus security</li>
                </ul>
              </div>

              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-[#16D9FF] uppercase">
                  Contact
                </p>
                <ul className="mt-3.5 space-y-2.5 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <Mail className="size-3.5 text-[#16D9FF]" />
                    <span>support@campusfix.demo</span>
                  </li>
                  <li className="text-slate-400">Mon–Fri · 8:00–18:00</li>
                  <li className="text-slate-400">Emergency: campus security</li>
                  <li>
                    <Link
                      className="transition-colors hover:text-[#16D9FF]"
                      to="/student/login"
                    >
                      Sign in
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-2 border-t border-white/10 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-slate-300">
                © 2026 CampusFix. All rights reserved.
              </p>
              <p className="text-slate-400">
                Live reporting · Tracked maintenance
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
