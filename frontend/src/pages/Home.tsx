import { useCallback, useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Cog,
  Mail,
  Send,
  Sparkles,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import AnalyticsChart from '@/components/AnalyticsChart'
import AnimatedNumber from '@/components/AnimatedNumber'
import HeroCursorHeading from '@/components/HeroCursorHeading'
import HomeFallingBackdrop from '@/components/HomeFallingBackdrop'
import HorizontalFeatureGallery from '@/components/HorizontalFeatureGallery'
import Navbar from '@/components/Navbar'
import ScrollReveal, { RevealGroup } from '@/components/ScrollReveal'
import {
  ScrollTimelineStage,
  TimelineSection,
} from '@/components/ScrollTimelineStage'
import {
  CategoryIcon3D,
  CinematicHeroCampusDiorama,
  CtaCampusMiniScene,
  InteractiveCampusAnnotationsScene,
  PortalIllustration3D,
} from '@/components/SmartCampusVisuals'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useAuth } from '@/context/AuthContext'
import type { DashboardDto } from '@/lib/api-types'
import {
  countByStatus,
  demoIssues,
  teamWorkload as demoWorkload,
  weeklyActivity as demoWeeklyActivity,
} from '@/lib/demo-issues'
import { api } from '@/services/api'

const categoryCards: {
  num: string
  kind: 'electrical' | 'furniture' | 'projector' | 'other'
  title: string
  description: string
  spanClass: string
  accentTint: string
  threshold: string
}[] = [
  {
    num: '01',
    kind: 'electrical',
    title: 'Electrical',
    description:
      'Report flickering LED bulbs, ceiling fan failures, faulty wall sockets, switches, and classroom split AC electrical issues.',
    spanClass: 'md:col-span-7',
    accentTint: 'from-[#08BCEB]/12 via-[#2864EF]/6 to-transparent',
    threshold: '0',
  },
  {
    num: '02',
    kind: 'furniture',
    title: 'Furniture',
    description:
      'Log damaged student desks, broken classroom benches, loose chairs, and door or window latch repairs.',
    spanClass: 'md:col-span-5',
    accentTint: 'from-[#2864EF]/12 via-[#F1F7FF] to-transparent',
    threshold: '0.14',
  },
  {
    num: '03',
    kind: 'projector',
    title: 'Projector',
    description:
      'Report dim projector lamps, alignment faults, smart-board touch issues, and AV input cables.',
    spanClass: 'md:col-span-5',
    accentTint: 'from-[#773EEA]/12 via-[#F1F7FF] to-transparent',
    threshold: '0.28',
  },
  {
    num: '04',
    kind: 'other',
    title: 'Other Classroom Issues',
    description:
      'Submit plumbing leaks, whiteboard replacements, ventilation problems, and general classroom infrastructure maintenance.',
    spanClass: 'md:col-span-7',
    accentTint: 'from-[#E9AF39]/14 via-[#08BCEB]/6 to-transparent',
    threshold: '0.42',
  },
]

const portalShowcases: {
  num: string
  roleKey: 'student' | 'staff' | 'admin'
  title: string
  description: string
  highlights: string[]
  to?: string
  cta?: string
}[] = [
  {
    num: '01',
    roleKey: 'student',
    title: 'STUDENT',
    description:
      'Report classroom problems, track complaints and receive notifications.',
    highlights: [
      'Student USN login & registration',
      'Room location & photo capture',
      'Confirm resolved fix or reopen',
    ],
    to: '/student/login',
    cta: 'Student portal login',
  },
  {
    num: '02',
    roleKey: 'staff',
    title: 'MAINTENANCE STAFF',
    description:
      'View assigned complaints, manage repair work and update issue status.',
    highlights: [
      'Assigned maintenance queue',
      'Detailed classroom issue logs',
      'Live repair progress updates',
    ],
  },
  {
    num: '03',
    roleKey: 'admin',
    title: 'ADMIN',
    description:
      'Manage staff, teams, complaints and maintenance operations.',
    highlights: [
      'Staff & team administration',
      'Complaint assignment control',
      'Campus turnaround analytics',
    ],
  },
]

const workflowStages = [
  {
    num: '01',
    label: 'REPORT',
    description: 'A student reports a classroom problem.',
    icon: ClipboardCheck,
    accent: 'from-[#08BCEB] to-[#2864EF]',
    threshold: '0',
  },
  {
    num: '02',
    label: 'ASSIGN',
    description: 'The maintenance team receives the complaint.',
    icon: Send,
    accent: 'from-[#2864EF] to-[#6366F1]',
    threshold: '0.16',
  },
  {
    num: '03',
    label: 'REPAIR',
    description: 'Staff works on resolving the problem.',
    icon: Wrench,
    accent: 'from-[#E9AF39] to-[#D97706]',
    threshold: '0.32',
  },
  {
    num: '04',
    label: 'CONFIRM',
    description: 'The student confirms whether the problem is fixed.',
    icon: CheckCircle2,
    accent: 'from-[#2864EF] to-[#773EEA]',
    threshold: '0.48',
  },
]

function getHeroAutoReveal(): boolean {
  if (typeof window === 'undefined') return true
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    window.matchMedia('(hover: none), (pointer: coarse)').matches
  )
}

export default function Home({ ready = true }: { ready?: boolean }) {
  const { user, initializing } = useAuth()
  const [liveDashboard, setLiveDashboard] = useState<DashboardDto | null>(null)
  const [autoReveal] = useState(getHeroAutoReveal)
  const [interactiveRevealed, setInteractiveRevealed] = useState(false)
  const [analyticsReached, setAnalyticsReached] = useState(false)

  const showHeroFollowUp = ready && (autoReveal || interactiveRevealed)

  const handleSectionReachChange = useCallback(
    (index: number, reached: boolean) => {
      if (index === 5 && reached) {
        setAnalyticsReached(true)
      }
    },
    [],
  )

  useEffect(() => {
    if (initializing || !user) {
      return
    }

    let cancelled = false
    api
      .getDashboard()
      .then((data) => {
        if (!cancelled) setLiveDashboard(data)
      })
      .catch(() => {
        // Keep illustrative sample dashboard if unauthenticated or offline.
      })

    return () => {
      cancelled = true
    }
  }, [initializing, user])

  const activeDashboard = user ? liveDashboard : null
  const fallbackCounts = countByStatus(demoIssues)
  const counts = activeDashboard?.counts ?? fallbackCounts
  const chartData =
    activeDashboard && activeDashboard.weeklyActivity.length > 0
      ? activeDashboard.weeklyActivity
      : demoWeeklyActivity
  const rawWorkload =
    activeDashboard && activeDashboard.teamWorkload.length > 0
      ? activeDashboard.teamWorkload
      : demoWorkload
  const filterAllowedTeams = (items: typeof rawWorkload) =>
    items
      .filter((team) => {
        const normalized = team.team.trim().toLowerCase()
        return normalized === 'electrical' || normalized === 'it support'
      })
      .map((team) => ({
        ...team,
        team:
          team.team.trim().toLowerCase() === 'it support'
            ? 'IT Support'
            : team.team,
      }))
  const matchedWorkload = filterAllowedTeams(rawWorkload)
  const workload =
    matchedWorkload.length > 0
      ? matchedWorkload
      : filterAllowedTeams(demoWorkload)
  const resolutionRate = counts.total
    ? Math.round((counts.resolved / counts.total) * 100)
    : 0
  const isLive = Boolean(activeDashboard)

  return (
    <div className="relative min-h-screen bg-[#FDFEFF] text-[#142B50]">
      <HomeFallingBackdrop />

      <Navbar />

      <ScrollTimelineStage onSectionReachChange={handleSectionReachChange}>
        {/* 01 — HERO (LEFT NODE) */}
        <TimelineSection
          index={0}
          side="left"
          stepLabel="01"
          nodeLabel="Hero Section"
          nodeOffsetClass="top-14 md:top-18"
          className="border-b border-slate-200/80 bg-[#FDFEFF]"
        >
          <div
            className="cf-blueprint-grid pointer-events-none absolute inset-0 opacity-75"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -top-28 right-0 size-[32rem] rounded-full bg-[radial-gradient(circle,rgba(8,188,235,0.16),rgba(40,100,239,0.09)_48%,transparent_75%)] blur-3xl"
            aria-hidden="true"
          />

          <div className="relative pt-10 pb-20 md:pt-14 md:pb-24">
            <div className="max-w-4xl">
              <div className={ready ? 'cf-hero-enter-title' : 'opacity-0'}>
                <div className="inline-flex items-center gap-2.5 rounded-full border border-[#2864EF]/20 bg-white/92 px-4 py-1.5 text-[0.68rem] font-bold tracking-[0.2em] text-[#142B50] uppercase shadow-[0_8px_24px_-10px_rgba(40,100,239,0.22)] backdrop-blur-md">
                  <span className="flex size-5 items-center justify-center rounded-full bg-gradient-to-br from-[#FDE68A] via-[#E9AF39] to-[#D97706] text-[#142B50]">
                    <Cog className="size-3" />
                  </span>
                  <span>CAMPUSFIX / SMART CAMPUS MAINTENANCE</span>
                  <Sparkles className="size-3.5 text-[#08BCEB]" />
                </div>
              </div>

              <HeroCursorHeading
                ready={ready}
                align="left"
                onRevealComplete={() => setInteractiveRevealed(true)}
              />

              <div
                className={`${showHeroFollowUp ? 'cf-hero-enter-actions' : 'pointer-events-none opacity-0'} mt-3 max-w-2xl`}
              >
                <p className="text-sm leading-relaxed text-[#64748B] sm:text-base md:text-lg">
                  From electrical faults to broken classroom equipment — report
                  issues in seconds, track repair progress live, and verify
                  every fix in one connected workflow.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <Button
                    asChild
                    size="lg"
                    className="cf-magnetic-btn h-12 rounded-xl border border-[#2864EF]/25 bg-gradient-to-r from-[#08BCEB] via-[#2864EF] to-[#773EEA] px-7 text-sm font-semibold text-white shadow-[0_14px_32px_-10px_rgba(40,100,239,0.55)] hover:brightness-105"
                  >
                    <Link to="/report">
                      Report an Issue
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="cf-magnetic-btn h-12 rounded-xl border-[#2864EF]/20 bg-white/92 px-7 text-sm font-semibold text-[#142B50] shadow-[0_8px_22px_-10px_rgba(20,43,80,0.14)] backdrop-blur-md hover:border-[#08BCEB] hover:bg-[#F1F7FF]"
                  >
                    <Link to="/track">Track Complaint</Link>
                  </Button>
                </div>
              </div>
            </div>

            <CinematicHeroCampusDiorama ready={ready} />
          </div>
        </TimelineSection>

        {/* 02 — SMART CAMPUS (RIGHT NODE · TEXT RIGHT, ILLUSTRATION LEFT) */}
        <TimelineSection
          index={1}
          side="right"
          stepLabel="02"
          id="about"
          nodeLabel="Smart Campus Overview"
          nodeOffsetClass="top-18 md:top-24"
          className="scroll-mt-24 border-b border-slate-200/80 bg-[#F1F7FF]/80 py-18 md:py-24"
        >
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
            <div className="cf-story-visual order-2 lg:order-1">
              <InteractiveCampusAnnotationsScene />
            </div>

            <div className="order-1 lg:order-2 lg:text-right">
              <p className="cf-story-heading text-xs font-bold tracking-[0.2em] text-[#2864EF] uppercase">
                02 // SMART CAMPUS ARCHITECTURE
              </p>
              <h2 className="cf-story-heading font-heading mt-2.5 text-3xl font-bold tracking-tight text-balance text-[#142B50] md:text-4xl">
                One Smarter Campus. Better Everyday Experiences.
              </h2>
              <p className="cf-story-desc mt-4 text-sm leading-relaxed text-[#64748B] md:text-base">
                Every classroom depends on functioning lighting, clean power,
                durable furniture, and working AV hardware. Explore the classroom
                markers to inspect how CampusFix maps maintenance needs.
              </p>

              <div className="mt-7 grid grid-cols-2 gap-3 text-left">
                {[
                  { label: 'ROOM-LEVEL', value: 'Exact Block & Room' },
                  { label: 'EVIDENCE', value: 'Photo Verification' },
                  { label: 'ROUTING', value: 'Team Dispatch' },
                  { label: 'CLOSURE', value: 'Student Sign-Off' },
                ].map((spec, idx) => (
                  <div
                    key={spec.label}
                    style={{ '--cf-stagger': idx } as CSSProperties}
                    className="cf-story-card rounded-2xl border border-[#2864EF]/12 bg-white/90 p-3.5 shadow-xs backdrop-blur-md"
                  >
                    <p className="text-[0.62rem] font-bold tracking-[0.18em] text-[#08BCEB] uppercase">
                      {spec.label}
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#142B50]">
                      {spec.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TimelineSection>

        {/* 03 — MAINTENANCE CATEGORIES (LEFT NODE) */}
        <TimelineSection
          index={2}
          side="left"
          stepLabel="03"
          id="features"
          nodeLabel="Maintenance Categories"
          nodeOffsetClass="top-18 md:top-24"
          className="scroll-mt-24 border-b border-slate-200/80 bg-[#FDFEFF] py-18 md:py-24"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="cf-story-heading text-xs font-bold tracking-[0.2em] text-[#2864EF] uppercase">
                03 // MAINTENANCE CATEGORIES
              </p>
              <h2 className="cf-story-heading font-heading mt-2 text-3xl font-bold tracking-tight text-balance text-[#142B50] md:text-4xl">
                Targeted categories for rapid classroom triage
              </h2>
            </div>
            <p className="cf-story-desc max-w-sm text-xs leading-relaxed text-[#64748B] md:text-sm">
              Structured intake routes electrical, furniture, AV projector, and
              other classroom issues straight to the right team.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-12">
            {categoryCards.map((card) => (
              <div
                key={card.num}
                data-step-threshold={card.threshold}
                data-step-reached="false"
                className={`${card.spanClass} cf-step-item cf-card-3d cf-card-3d-tilt group relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white/92 p-7 shadow-[0_18px_46px_-22px_rgba(20,43,80,0.14)] backdrop-blur-xl hover:border-[#08BCEB]/65`}
              >
                <div
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${card.accentTint} opacity-75 transition-opacity duration-300 group-hover:opacity-100`}
                  aria-hidden="true"
                />

                <div className="relative flex h-full flex-col justify-between gap-6">
                  <div className="flex items-start justify-between gap-4">
                    <span className="rounded-xl border border-[#2864EF]/15 bg-[#F1F7FF] px-3 py-1 text-xs font-bold tracking-[0.18em] text-[#2864EF]">
                      {card.num}
                    </span>
                    <div className="transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-105">
                      <CategoryIcon3D kind={card.kind} />
                    </div>
                  </div>

                  <div>
                    <h3 className="font-heading text-xl font-bold text-[#142B50]">
                      {card.num} — {card.title}
                    </h3>
                    <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#64748B]">
                      {card.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200/75 pt-4">
                    <Link
                      to="/report"
                      className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#2864EF] uppercase transition-colors hover:text-[#773EEA]"
                    >
                      Explore & report
                      <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </Link>
                    <span className="h-1 w-10 rounded-full bg-gradient-to-r from-[#08BCEB] to-[#2864EF] opacity-60 transition-all group-hover:w-16 group-hover:opacity-100" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </TimelineSection>

        {/* 04 — THREE USER PORTALS (RIGHT NODE) */}
        <TimelineSection
          index={3}
          side="right"
          stepLabel="04"
          nodeLabel="Three User Portals"
          nodeOffsetClass="top-18 md:top-24"
          className="border-b border-slate-200/80 bg-[#F1F7FF]/80 py-18 md:py-24"
        >
          <div className="ml-auto max-w-2xl lg:text-right">
            <p className="cf-story-heading text-xs font-bold tracking-[0.2em] text-[#2864EF] uppercase">
              04 // THREE USER PORTALS
            </p>
            <h2 className="cf-story-heading font-heading mt-2 text-3xl font-bold tracking-tight text-balance text-[#142B50] md:text-4xl">
              One Platform. Three Connected Experiences.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {portalShowcases.map((portal, idx) => (
              <Card
                key={portal.num}
                style={{ '--cf-stagger': idx } as CSSProperties}
                className="cf-story-card cf-card-3d cf-card-3d-tilt group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/90 bg-white/92 backdrop-blur-xl hover:border-[#2864EF]/45"
              >
                <CardHeader className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="rounded-xl bg-[#F1F7FF] px-3 py-1 text-xs font-bold tracking-[0.16em] text-[#2864EF]">
                      {portal.num} — {portal.title}
                    </span>
                    <div className="transition-transform duration-300 group-hover:scale-105">
                      <PortalIllustration3D role={portal.roleKey} />
                    </div>
                  </div>
                  <CardTitle className="font-heading text-lg font-bold text-[#142B50]">
                    {portal.description}
                  </CardTitle>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col justify-between gap-6">
                  <ul className="space-y-2.5 border-t border-slate-200/75 pt-4 text-xs font-medium text-[#64748B]">
                    {portal.highlights.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <CheckCircle2 className="size-4 shrink-0 text-[#08BCEB]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {portal.to && portal.cta ? (
                    <Button
                      asChild
                      variant="outline"
                      className="cf-magnetic-btn w-full justify-between rounded-xl border-[#2864EF]/20 bg-[#F1F7FF]/70 text-xs font-bold text-[#142B50] hover:border-[#2864EF] hover:bg-[#2864EF] hover:text-white"
                    >
                      <Link to={portal.to}>
                        {portal.cta}
                        <ArrowRight className="size-4" />
                      </Link>
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        </TimelineSection>

        {/* 05 — HOW CAMPUSFIX WORKS (LEFT NODE) */}
        <TimelineSection
          index={4}
          side="left"
          stepLabel="05"
          id="how-it-works"
          nodeLabel="How CampusFix Works"
          nodeOffsetClass="top-18 md:top-24"
          className="scroll-mt-24 border-b border-slate-200/80 bg-[#FDFEFF] py-18 md:py-24"
        >
          <div className="max-w-2xl">
            <p className="cf-story-heading text-xs font-bold tracking-[0.2em] text-[#2864EF] uppercase">
              05 // HOW CAMPUSFIX WORKS
            </p>
            <h2 className="cf-story-heading font-heading mt-2 text-3xl font-bold tracking-tight text-balance text-[#142B50] md:text-4xl">
              Every Report Starts a Better Campus.
            </h2>
          </div>

          <ol className="relative mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <span
              className="pointer-events-none absolute top-11 right-[12%] left-[12%] hidden h-0.5 rounded-full bg-slate-200/85 lg:block"
              aria-hidden="true"
            />
            <span
              data-step-connector=""
              className="pointer-events-none absolute top-11 right-[12%] left-[12%] hidden h-0.5 origin-left rounded-full bg-gradient-to-r from-[#08BCEB] via-[#2864EF] to-[#773EEA] shadow-[0_0_14px_rgba(8,188,235,0.5)] transition-transform duration-150 ease-out lg:block"
              style={{ transform: 'scaleX(0)' }}
              aria-hidden="true"
            />

            {workflowStages.map((stage) => {
              const Icon = stage.icon
              return (
                <li
                  key={stage.num}
                  data-step-threshold={stage.threshold}
                  data-step-reached="false"
                  className="cf-step-item cf-card-3d cf-card-3d-tilt relative flex flex-col items-start rounded-3xl border border-slate-200/90 bg-white/92 p-6 backdrop-blur-xl lg:items-center lg:text-center"
                >
                  <div className="relative flex items-center justify-center">
                    <span
                      className={`cf-step-badge flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br ${stage.accent} text-white ring-4 ring-[#FDFEFF] transition-shadow duration-300`}
                    >
                      <Icon className="size-6" />
                    </span>
                    <span className="absolute -top-2 -right-3 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[0.65rem] font-bold tracking-wider text-[#142B50] shadow-xs">
                      {stage.num}
                    </span>
                  </div>

                  <h3 className="font-heading mt-5 text-sm font-bold tracking-[0.14em] text-[#142B50] uppercase">
                    {stage.num} {stage.label}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                    {stage.description}
                  </p>
                </li>
              )
            })}
          </ol>
        </TimelineSection>

        {/* 06 — DASHBOARD & FEATURE SHOWCASE (RIGHT NODE) */}
        <TimelineSection
          index={5}
          side="right"
          stepLabel="06"
          nodeLabel="Dashboard Showcase"
          nodeOffsetClass="top-18 md:top-24"
          className="border-b border-slate-200/80 bg-[#F1F7FF]/80 py-18 md:py-24"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Badge
              variant="outline"
              className={
                isLive
                  ? 'cf-story-heading border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700'
                  : 'cf-story-heading border-[#2864EF]/25 bg-white text-xs font-semibold text-[#2864EF]'
              }
            >
              {isLive ? 'Live CampusFix API data' : 'Illustrative Sample Preview'}
            </Badge>

            <div className="max-w-2xl lg:text-right">
              <p className="cf-story-heading text-xs font-bold tracking-[0.2em] text-[#2864EF] uppercase">
                06 // DASHBOARD SHOWCASE
              </p>
              <h2 className="cf-story-heading font-heading mt-2 text-3xl font-bold tracking-tight text-balance text-[#142B50] md:text-4xl">
                Making Classroom Maintenance More Transparent.
              </h2>
            </div>
          </div>

          <div
            className="cf-story-visual cf-scroll-parallax mt-10 grid gap-6 lg:grid-cols-[1.25fr_0.75fr]"
            data-scroll-parallax=""
          >
            <Card className="rounded-3xl border border-slate-200/90 bg-white/92 shadow-[0_24px_60px_-24px_rgba(20,43,80,0.18)] backdrop-blur-xl">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="font-heading text-base font-bold text-[#142B50]">
                    Campus Complaint Overview & Activity
                  </CardTitle>
                  <p className="text-xs text-[#64748B]">
                    Weekly reported vs. resolved volume and active status totals
                  </p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-xl bg-[#F1F7FF] text-[#2864EF]">
                  <Activity className="size-4" />
                </span>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    {
                      label: 'Total',
                      val: counts.total,
                      tone: 'text-[#142B50]',
                      bg: 'bg-[#F1F7FF]',
                    },
                    {
                      label: 'Open',
                      val: counts.open,
                      tone: 'text-amber-600',
                      bg: 'bg-amber-50/80',
                    },
                    {
                      label: 'In Progress',
                      val: counts.inProgress,
                      tone: 'text-[#2864EF]',
                      bg: 'bg-blue-50/80',
                    },
                    {
                      label: 'Closed',
                      val: counts.resolved,
                      tone: 'text-emerald-600',
                      bg: 'bg-emerald-50/80',
                    },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className={`rounded-2xl border border-slate-200/75 ${stat.bg} p-3`}
                    >
                      <p className="text-[0.65rem] font-bold tracking-wider text-slate-500 uppercase">
                        {stat.label}
                      </p>
                      <p
                        className={`mt-1 text-xl font-bold tabular-nums ${stat.tone}`}
                      >
                        <AnimatedNumber
                          value={stat.val}
                          active={analyticsReached}
                        />
                      </p>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-[#FDFEFF] p-3">
                  <AnalyticsChart
                    data={chartData}
                    animateBars={analyticsReached}
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="flex flex-col gap-3 rounded-3xl border border-slate-200/90 bg-white/92 shadow-[0_24px_60px_-24px_rgba(20,43,80,0.18)] backdrop-blur-xl lg:self-start">
              <CardHeader className="pb-1">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="font-heading text-base font-bold text-[#142B50]">
                    Resolution & Team Workload
                  </CardTitle>
                  <span className="rounded-full bg-[#F1F7FF] px-2.5 py-1 text-[0.7rem] font-bold text-[#2864EF]">
                    <AnimatedNumber
                      value={resolutionRate}
                      active={analyticsReached}
                      suffix="% resolved"
                    />
                  </span>
                </div>
                <p className="text-xs text-[#64748B]">
                  Queue distribution across maintenance departments
                </p>
              </CardHeader>

              <CardContent className="space-y-4 pt-1">
                <div className="space-y-3.5">
                  {workload.slice(0, 2).map((team) => {
                    const pct = Math.min(
                      100,
                      Math.round(
                        (team.assigned / Math.max(1, team.capacity)) * 100,
                      ),
                    )
                    return (
                      <div key={team.team}>
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#142B50]">
                            {team.team}
                          </span>
                          <span className="font-semibold tabular-nums text-[#64748B]">
                            {team.assigned}/{team.capacity}
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#08BCEB] via-[#2864EF] to-[#773EEA] transition-[width] duration-700 ease-out"
                            style={{ width: analyticsReached ? `${pct}%` : '0%' }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="rounded-2xl border border-[#08BCEB]/25 bg-[#F1F7FF]/90 p-3.5 text-xs">
                  <p className="font-bold text-[#142B50]">
                    {isLive
                      ? 'Synced with your live CampusFix workspace'
                      : 'Illustrative preview metrics'}
                  </p>
                  <p className="mt-0.5 text-[0.72rem] text-[#64748B]">
                    Sign in via Student, Staff, or Admin portal to access live
                    campus operational data.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Interactive Draggable Feature Gallery */}
          <div className="cf-story-visual mt-10">
            <HorizontalFeatureGallery />
          </div>
        </TimelineSection>

        {/* 07 — FINAL CALL TO ACTION (LEFT NODE) */}
        <TimelineSection
          index={6}
          side="left"
          stepLabel="07"
          nodeLabel="Final Call to Action"
          nodeOffsetClass="top-18 md:top-24"
          className="bg-[#FDFEFF] py-18 md:py-24"
        >
          <div className="cf-story-card cf-card-3d relative overflow-hidden rounded-[2rem] border border-[#2864EF]/18 bg-gradient-to-br from-[#FDFEFF] via-[#F1F7FF] to-[#E6F0FF] px-6 py-12 shadow-[0_28px_70px_-24px_rgba(20,43,80,0.18)] md:px-12 md:py-16">
            <div
              className="cf-blueprint-grid pointer-events-none absolute inset-0 opacity-65"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-[#08BCEB]/18 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -right-24 -bottom-24 size-80 rounded-full bg-[#773EEA]/15 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative grid items-center gap-8 md:grid-cols-[1.2fr_0.8fr]">
              <div>
                <span className="cf-story-heading inline-flex items-center gap-2 rounded-full border border-[#E9AF39]/45 bg-white/90 px-3.5 py-1 text-[0.68rem] font-bold tracking-[0.18em] text-[#142B50] uppercase">
                  <Sparkles className="size-3 text-[#E9AF39]" />
                  07 // GET STARTED
                </span>
                <h2 className="cf-story-heading font-heading mt-4 text-3xl font-bold tracking-tight text-balance text-[#142B50] md:text-4xl">
                  Let&apos;s Build a Smarter Campus Together.
                </h2>
                <p className="cf-story-desc mt-3 max-w-xl text-sm leading-relaxed text-[#64748B] md:text-base">
                  One connected platform for reporting, tracking and resolving
                  classroom maintenance issues.
                </p>

                <div className="cf-story-cta mt-7 flex flex-col gap-3 sm:flex-row">
                  <Button
                    asChild
                    size="lg"
                    className="cf-magnetic-btn h-12 rounded-xl border border-[#2864EF]/20 bg-gradient-to-r from-[#08BCEB] via-[#2864EF] to-[#773EEA] px-7 font-semibold text-white shadow-[0_12px_28px_-8px_rgba(40,100,239,0.5)] hover:brightness-105"
                  >
                    <Link to="/register">
                      Get Started
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="cf-magnetic-btn h-12 rounded-xl border-[#2864EF]/20 bg-white/92 px-7 font-semibold text-[#142B50] hover:border-[#08BCEB] hover:bg-[#F1F7FF]"
                  >
                    <a href="#about">Explore CampusFix</a>
                  </Button>
                </div>
              </div>

              <div className="cf-story-visual">
                <CtaCampusMiniScene />
              </div>
            </div>
          </div>
        </TimelineSection>
      </ScrollTimelineStage>

<<<<<<< HEAD
      <footer className="relative z-10 overflow-x-clip border-t border-slate-200/80 bg-[#F1F7FF]/75">
        <RevealGroup threshold={0.05}>
          <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-12 md:grid-cols-[1.5fr_1fr_1fr_1fr] md:px-6">
            <ScrollReveal variant="text" grouped delayMs={0} className="space-y-3">
              <Link to="/" className="flex w-fit items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-indigo-500 text-primary-foreground shadow-sm shadow-primary/30">
                  <Wrench className="size-4" />
                </span>
                <span className="font-semibold tracking-tight text-[#142B50]">
                  CampusFix
                </span>
              </Link>
              <p className="max-w-xs text-xs leading-relaxed text-[#64748B]">
                Smart campus issue reporting and maintenance management, keeping
                every classroom operational.
              </p>
              <Badge
                variant="outline"
                className="border-dashed border-slate-300 bg-white text-[0.65rem] text-[#64748B]"
              >
                Connected to the CampusFix API
              </Badge>
            </ScrollReveal>

            <ScrollReveal variant="text" grouped delayMs={90}>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#142B50] uppercase">
                Product
              </p>
              <ul className="mt-3 space-y-2 text-xs text-[#64748B]">
                <li>
                  <Link className="transition-colors hover:text-[#142B50]" to="/report">
                    Report an issue
                  </Link>
                </li>
                <li>
                  <Link className="transition-colors hover:text-[#142B50]" to="/track">
                    Track a ticket
                  </Link>
                </li>
                <li>
                  <Link className="transition-colors hover:text-[#142B50]" to="/student">
                    Student dashboard
                  </Link>
                </li>
                <li>
                  <Link className="transition-colors hover:text-[#142B50]" to="/admin">
                    Admin dashboard
                  </Link>
                </li>
              </ul>
            </ScrollReveal>

            <ScrollReveal variant="text" grouped delayMs={170}>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#142B50] uppercase">
                Operations
              </p>
              <ul className="mt-3 space-y-2 text-xs text-[#64748B]">
                <li>
                  <Link
                    className="transition-colors hover:text-[#142B50]"
                    to="/staff/login"
                  >
                    Staff portal
                  </Link>
                </li>
                <li>
                  <Link
                    className="transition-colors hover:text-[#142B50]"
                    to="/admin/login"
                  >
                    Administrator portal
                  </Link>
                </li>
                <li>
                  <Link className="transition-colors hover:text-[#142B50]" to="/staff">
                    Staff dashboard
                  </Link>
                </li>
                <li>Maintenance teams</li>
                <li>Facilities planning</li>
              </ul>
            </ScrollReveal>

            <ScrollReveal variant="text" grouped delayMs={250}>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#142B50] uppercase">
                Contact
              </p>
              <ul className="mt-3 space-y-2 text-xs text-[#64748B]">
                <li className="flex items-center gap-2">
                  <Mail className="size-3.5" />
                  support@campusfix.demo
                </li>
                <li>Mon–Fri · 8:00–18:00</li>
                <li>Emergency: campus security</li>
                <li>
                  <Link
                    className="transition-colors hover:text-[#142B50]"
                    to="/student/login"
                  >
                    Sign in
                  </Link>
                </li>
              </ul>
            </ScrollReveal>
          </div>

          <ScrollReveal variant="text" grouped delayMs={320} className="border-t border-slate-200/80">
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between md:px-6">
              <p>© 2026 CampusFix · Smart campus maintenance</p>
              <p>Live reporting · Tracked maintenance</p>
            </div>
          </ScrollReveal>
        </RevealGroup>
=======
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
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
      </footer>
    </div>
  )
}
