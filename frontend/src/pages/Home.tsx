import { useCallback, useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Cog,
  Mail,
  MapPin,
  Send,
  Sparkles,
  Users,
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
  CtaCampusMiniScene,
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
    accentTint: 'from-[#2563EB]/18 via-[#4338CA]/10 to-transparent',
    threshold: '0',
  },
  {
    num: '02',
    kind: 'furniture',
    title: 'Furniture',
    description:
      'Log damaged student desks, broken classroom benches, loose chairs, and door or window latch repairs.',
    spanClass: 'md:col-span-5',
    accentTint: 'from-[#2563EB]/18 via-[#4338CA]/10 to-transparent',
    threshold: '0.14',
  },
  {
    num: '03',
    kind: 'projector',
    title: 'Projector',
    description:
      'Report dim projector lamps, alignment faults, smart-board touch issues, and AV input cables.',
    spanClass: 'md:col-span-5',
    accentTint: 'from-[#4338CA]/18 via-[#2563EB]/8 to-transparent',
    threshold: '0.28',
  },
  {
    num: '04',
    kind: 'other',
    title: 'Other Classroom Issues',
    description:
      'Submit desk and chair repairs, whiteboard replacements, ventilation problems, and general classroom infrastructure maintenance.',
    spanClass: 'md:col-span-7',
    accentTint: 'from-[#06B6D4]/16 via-[#2563EB]/8 to-transparent',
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
    accent: 'from-[#4338CA] to-[#2563EB]',
    threshold: '0',
  },
  {
    num: '02',
    label: 'ASSIGN',
    description: 'The maintenance team receives the complaint.',
    icon: Send,
    accent: 'from-[#2563EB] to-[#06B6D4]',
    threshold: '0.16',
  },
  {
    num: '03',
    label: 'REPAIR',
    description: 'Staff works on resolving the problem.',
    icon: Wrench,
    accent: 'from-[#4338CA] to-[#8B5CF6]',
    threshold: '0.32',
  },
  {
    num: '04',
    label: 'CONFIRM',
    description: 'The student confirms whether the problem is fixed.',
    icon: CheckCircle2,
    accent: 'from-[#06B6D4] to-[#2563EB]',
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
    <div className="relative min-h-screen overflow-x-clip bg-[#0F172A] text-[#FFFFFF]">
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
          dark
          className="border-b border-white/10 bg-[#0F172A]"
        >
          <div
            className="cf-blueprint-grid pointer-events-none absolute inset-0 opacity-12"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -top-28 right-0 size-[32rem] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.22),rgba(67,56,202,0.14)_48%,transparent_75%)] blur-3xl"
            aria-hidden="true"
          />

          <div className="relative pt-10 pb-20 md:pt-14 md:pb-24">
            <div className="max-w-4xl">
              <div className={ready ? 'cf-hero-enter-title' : 'opacity-0'}>
                <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#1E293B]/90 px-4 py-1.5 text-[0.68rem] font-bold tracking-[0.2em] text-[#E2E8F0] uppercase shadow-[0_8px_24px_-10px_rgba(37,99,235,0.35)] backdrop-blur-md">
                  <span className="flex size-5 items-center justify-center rounded-full bg-gradient-to-br from-[#FDE68A] via-[#F4B942] to-[#D97706] text-[#172554]">
                    <Cog className="size-3" />
                  </span>
                  <span>CAMPUSFIX / SMART CAMPUS MAINTENANCE</span>
                  <Sparkles className="size-3.5 text-[#67E8F9]" />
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
                <p className="text-sm leading-relaxed text-[#CBD5E1] sm:text-base md:text-lg">
                  From electrical faults to broken classroom equipment — report
                  issues in seconds, track repair progress live, and verify
                  every fix in one connected workflow.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <Button
                    asChild
                    size="lg"
                    className="cf-magnetic-btn h-12 rounded-xl border border-[#4338CA]/40 bg-[#4338CA] px-7 text-sm font-semibold text-white shadow-[0_14px_32px_-10px_rgba(67,56,202,0.55)] transition-colors hover:bg-[#3730A3]"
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
                    className="cf-magnetic-btn h-12 rounded-xl border-white/20 bg-[#1E293B] px-7 text-sm font-semibold text-[#FFFFFF] shadow-xs hover:border-[#60A5FA]/50 hover:bg-[#1E293B]/80 hover:text-[#FFFFFF]"
                  >
                    <Link to="/track">Track Complaint</Link>
                  </Button>
                </div>
              </div>
            </div>

            {/* Workflow storytelling replacement for the hero 3D diagram */}
            <div
              className={`${ready ? 'cf-hero-enter-dashboard' : 'opacity-0'} mt-12 rounded-3xl border border-[rgba(148,163,184,0.22)] bg-[#10182D]/90 p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.5)] backdrop-blur-xl sm:p-8`}
            >
              <div className="max-w-2xl">
                <p className="text-xs font-bold tracking-[0.2em] text-[#06B6D4] uppercase">
                  MAINTENANCE WORKFLOW
                </p>
                <h2 className="font-heading mt-2 text-2xl font-bold tracking-tight text-balance text-[#FFFFFF] sm:text-3xl">
                  From Classroom Issue to Confirmed Resolution.
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#CBD5E1]">
                  Every complaint follows a clear journey, keeping students,
                  maintenance staff and administrators connected.
                </p>
              </div>

              <div className="relative mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <span
                  className="pointer-events-none absolute top-7 right-[10%] left-[10%] hidden h-0.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#06B6D4] to-[#8B5CF6] opacity-70 lg:block"
                  aria-hidden="true"
                />
                {[
                  {
                    num: '01',
                    label: 'REPORT',
                    description:
                      'Students submit classroom complaints with issue descriptions, classroom information and supporting photos.',
                    icon: ClipboardCheck,
                    ring: 'border-[#2563EB]/40 bg-[#172554] text-[#60A5FA]',
                  },
                  {
                    num: '02',
                    label: 'ASSIGN',
                    description:
                      'Administrators coordinate complaints and assign appropriate maintenance staff or teams.',
                    icon: Send,
                    ring: 'border-[#06B6D4]/40 bg-[#172554] text-[#67E8F9]',
                  },
                  {
                    num: '03',
                    label: 'REPAIR',
                    description:
                      'Maintenance staff inspect the issue, update progress and record repair information.',
                    icon: Wrench,
                    ring: 'border-[#8B5CF6]/40 bg-[#172554] text-[#C4B5FD]',
                  },
                  {
                    num: '04',
                    label: 'CONFIRM',
                    description:
                      'Students receive a notification and confirm whether the issue has been resolved. They can reopen it if the problem remains.',
                    icon: CheckCircle2,
                    ring: 'border-[#06B6D4]/40 bg-[#172554] text-[#67E8F9]',
                  },
                ].map((step) => {
                  const StepIcon = step.icon
                  return (
                    <div
                      key={step.num}
                      className="relative flex flex-col rounded-2xl border border-[rgba(148,163,184,0.22)] bg-[#172554]/75 p-5 transition-colors hover:border-[#06B6D4]/50"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className={`relative z-10 flex size-11 items-center justify-center rounded-xl border ${step.ring}`}
                        >
                          <StepIcon className="size-5" />
                        </span>
                        <span className="font-mono text-2xl font-bold tracking-tight text-white/25">
                          {step.num}
                        </span>
                      </div>
                      <h3 className="font-heading mt-4 text-sm font-bold tracking-[0.14em] text-[#FFFFFF] uppercase">
                        {step.num} – {step.label}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
                        {step.description}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </TimelineSection>

        {/* 02 — PLATFORM CAPABILITIES (replaces interactive 3D diagram) */}
        <TimelineSection
          index={1}
          side="right"
          stepLabel="02"
          id="about"
          nodeLabel="Platform Capabilities"
          nodeOffsetClass="top-18 md:top-24"
          dark
          className="scroll-mt-24 border-b border-white/10 bg-[#0F172A] py-18 md:py-24"
        >
          <div className="max-w-3xl">
            <p className="cf-story-heading text-xs font-bold tracking-[0.2em] text-[#06B6D4] uppercase">
              02 // PLATFORM CAPABILITIES
            </p>
            <h2 className="cf-story-heading font-heading mt-2.5 text-3xl font-bold tracking-tight text-balance text-[#FFFFFF] md:text-4xl">
              Everything Your Campus Needs. One Smart Platform.
            </h2>
            <p className="cf-story-desc mt-4 text-sm leading-relaxed text-[#CBD5E1] md:text-base">
              CampusFix connects classroom reporting, maintenance coordination
              and verified resolution in one organised platform.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: '01',
                title: 'Room-Level Reporting',
                description:
                  'Students can identify the exact classroom and describe maintenance problems with relevant details.',
                icon: MapPin,
                accent: 'text-[#60A5FA] bg-[#2563EB]/15 border-[#2563EB]/30',
              },
              {
                num: '02',
                title: 'Visual Evidence',
                description:
                  'Allow students to attach photos so maintenance staff can understand the issue before attending.',
                icon: Camera,
                accent: 'text-[#67E8F9] bg-[#06B6D4]/15 border-[#06B6D4]/30',
              },
              {
                num: '03',
                title: 'Smart Team Routing',
                description:
                  'Organise complaints and coordinate the relevant maintenance teams for efficient handling.',
                icon: Users,
                accent: 'text-[#C4B5FD] bg-[#8B5CF6]/15 border-[#8B5CF6]/30',
              },
              {
                num: '04',
                title: 'Verified Resolution',
                description:
                  'Students can confirm whether an issue is actually fixed or reopen it if the problem continues.',
                icon: CheckCircle2,
                accent: 'text-[#67E8F9] bg-[#06B6D4]/15 border-[#06B6D4]/30',
              },
            ].map((feature, idx) => {
              const FeatureIcon = feature.icon
              return (
                <div
                  key={feature.num}
                  style={{ '--cf-stagger': idx } as CSSProperties}
                  className="cf-story-card flex h-full flex-col rounded-2xl border border-[rgba(148,163,184,0.22)] bg-[#172554]/80 p-6 shadow-[0_14px_34px_-18px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#06B6D4]/50"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`flex size-10 items-center justify-center rounded-xl border ${feature.accent}`}
                    >
                      <FeatureIcon className="size-5" />
                    </span>
                    <span className="font-mono text-xs font-bold tracking-[0.18em] text-[#94A3B8]">
                      {feature.num}
                    </span>
                  </div>
                  <h3 className="font-heading mt-5 text-base font-bold text-[#FFFFFF]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
                    {feature.description}
                  </p>
                </div>
              )
            })}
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
          dark
          className="scroll-mt-24 border-b border-white/10 bg-[#0F172A] pt-18 pb-24 md:pt-24 md:pb-28"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="cf-story-heading text-xs font-bold tracking-[0.2em] text-[#67E8F9] uppercase">
                03 // MAINTENANCE CATEGORIES
              </p>
              <h2 className="cf-story-heading font-heading mt-2 text-3xl font-bold tracking-tight text-balance text-[#FFFFFF] md:text-4xl">
                Targeted categories for rapid classroom triage
              </h2>
            </div>
            <p className="cf-story-desc max-w-sm text-xs leading-relaxed text-[#CBD5E1] md:text-sm">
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
                className={`${card.spanClass} cf-step-item cf-card-3d-tilt group relative overflow-hidden rounded-3xl border border-white/12 bg-[#1E293B]/95 p-7 shadow-[0_18px_46px_-22px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-all hover:border-[#60A5FA]/50`}
              >
                <div
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${card.accentTint} opacity-75 transition-opacity duration-300 group-hover:opacity-100`}
                  aria-hidden="true"
                />

                <div className="relative flex h-full flex-col justify-between gap-6">
                  <div className="flex items-start justify-between gap-4">
                    <span className="rounded-xl border border-white/15 bg-[#0F172A]/75 px-3 py-1 text-xs font-bold tracking-[0.18em] text-[#67E8F9]">
                      {card.num}
                    </span>
                    <div className="transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-105">
                      <CategoryIcon3D kind={card.kind} />
                    </div>
                  </div>

                  <div>
                    <h3 className="font-heading text-xl font-bold text-[#FFFFFF]">
                      {card.num} — {card.title}
                    </h3>
                    <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#CBD5E1]">
                      {card.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/10 pt-4">
                    <Link
                      to="/report"
                      className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#60A5FA] uppercase transition-colors hover:text-[#67E8F9]"
                    >
                      Explore & report
                      <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </Link>
                    <span className="h-1 w-10 rounded-full bg-gradient-to-r from-[#06B6D4] to-[#2563EB] opacity-75 transition-all group-hover:w-16 group-hover:opacity-100" />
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
          dark
          className="border-b border-white/10 bg-[#0F172A] py-18 md:py-24"
        >
          <div className="ml-auto max-w-2xl lg:text-right">
            <p className="cf-story-heading text-xs font-bold tracking-[0.2em] text-[#67E8F9] uppercase">
              04 // THREE USER PORTALS
            </p>
            <h2 className="cf-story-heading font-heading mt-2 text-3xl font-bold tracking-tight text-balance text-[#FFFFFF] md:text-4xl">
              One Platform. Three Connected Experiences.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {portalShowcases.map((portal, idx) => (
              <Card
                key={portal.num}
                style={{ '--cf-stagger': idx } as CSSProperties}
                className="cf-story-card cf-card-3d-tilt group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/12 bg-[#1E293B]/95 shadow-[0_18px_46px_-22px_rgba(0,0,0,0.45)] backdrop-blur-xl hover:border-[#60A5FA]/50"
              >
                <CardHeader className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="rounded-xl border border-white/12 bg-[#0F172A]/75 px-3 py-1 text-xs font-bold tracking-[0.16em] text-[#60A5FA]">
                      {portal.num} — {portal.title}
                    </span>
                    <div className="transition-transform duration-300 group-hover:scale-105">
                      <PortalIllustration3D role={portal.roleKey} />
                    </div>
                  </div>
                  <CardTitle className="font-heading text-lg font-bold text-[#FFFFFF]">
                    {portal.description}
                  </CardTitle>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col justify-between gap-6">
                  <ul className="space-y-2.5 border-t border-white/10 pt-4 text-xs font-medium text-[#CBD5E1]">
                    {portal.highlights.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <CheckCircle2 className="size-4 shrink-0 text-[#67E8F9]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {portal.to && portal.cta ? (
                    <Button
                      asChild
                      variant="outline"
                      className="cf-magnetic-btn w-full justify-between rounded-xl border-white/20 bg-[#0F172A]/75 text-xs font-bold text-[#FFFFFF] hover:border-[#2563EB] hover:bg-[#4338CA] hover:text-white"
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
          dark
          className="scroll-mt-24 border-b border-white/10 bg-[#0F172A] pt-18 pb-24 md:pt-24 md:pb-28"
        >
          <div className="max-w-2xl">
            <p className="cf-story-heading text-xs font-bold tracking-[0.2em] text-[#67E8F9] uppercase">
              05 // HOW CAMPUSFIX WORKS
            </p>
            <h2 className="cf-story-heading font-heading mt-2 text-3xl font-bold tracking-tight text-balance text-[#FFFFFF] md:text-4xl">
              Every Report Starts a Better Campus.
            </h2>
          </div>

          <ol className="relative mt-12 grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <span
              className="pointer-events-none absolute top-11 right-[12%] left-[12%] hidden h-0.5 rounded-full bg-white/15 lg:block"
              aria-hidden="true"
            />
            <span
              data-step-connector=""
              className="pointer-events-none absolute top-11 right-[12%] left-[12%] hidden h-0.5 origin-left rounded-full bg-[#2563EB] shadow-[0_0_12px_rgba(37,99,235,0.5)] transition-transform duration-150 ease-out lg:block"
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
                  className="cf-step-item cf-card-3d-tilt relative flex h-full flex-col items-start rounded-3xl border border-white/12 bg-[#1E293B]/95 p-6 shadow-[0_18px_46px_-22px_rgba(0,0,0,0.45)] backdrop-blur-xl lg:items-center lg:text-center"
                >
                  <div className="relative flex items-center justify-center">
                    <span
                      className={`cf-step-badge flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br ${stage.accent} text-white ring-4 ring-[#1E293B] transition-shadow duration-300`}
                    >
                      <Icon className="size-6" />
                    </span>
                    <span className="absolute -top-2 -right-2.5 rounded-full border border-white/20 bg-[#0F172A] px-2 py-0.5 text-[0.65rem] font-bold tracking-wider text-[#FFFFFF] shadow-xs">
                      {stage.num}
                    </span>
                  </div>

                  <h3 className="font-heading mt-5 text-sm font-bold tracking-[0.14em] text-[#FFFFFF] uppercase">
                    {stage.num} {stage.label}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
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
          dark
          className="border-b border-white/10 bg-[#0F172A] pt-20 pb-18 text-white md:pt-24 md:pb-24"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <Badge
              variant="outline"
              className={
                isLive
                  ? 'cf-story-heading order-2 w-fit border-emerald-400/30 bg-emerald-500/15 text-xs font-semibold text-emerald-300 lg:order-1'
                  : 'cf-story-heading order-2 w-fit border-[#06B6D4]/35 bg-[#1E293B] text-xs font-semibold text-[#67E8F9] lg:order-1'
              }
            >
              {isLive ? 'Live CampusFix API data' : 'Illustrative Sample Preview'}
            </Badge>

            <div className="order-1 max-w-2xl lg:order-2 lg:text-right">
              <p className="cf-story-heading text-xs font-bold tracking-[0.2em] text-[#06B6D4] uppercase">
                06 // DASHBOARD SHOWCASE
              </p>
              <h2 className="cf-story-heading font-heading mt-2 text-3xl font-bold tracking-tight text-balance text-[#FFFFFF] md:text-4xl">
                Making Classroom Maintenance More Transparent.
              </h2>
            </div>
          </div>

          <div
            className="cf-story-visual cf-scroll-parallax mt-10 grid gap-6 lg:grid-cols-[1.25fr_0.75fr]"
            data-scroll-parallax=""
          >
            <Card className="rounded-3xl border border-white/12 bg-[#1E293B]/95 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)] backdrop-blur-xl">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="font-heading text-base font-bold text-[#FFFFFF]">
                    Campus Complaint Overview & Activity
                  </CardTitle>
                  <p className="text-xs text-[#94A3B8]">
                    Weekly reported vs. resolved volume and active status totals
                  </p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-xl bg-[#2563EB]/20 text-[#60A5FA]">
                  <Activity className="size-4" />
                </span>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    {
                      label: 'Total',
                      val: counts.total,
                      tone: 'text-[#FFFFFF]',
                      bg: 'bg-[#0F172A]/75 border-white/10',
                    },
                    {
                      label: 'Open',
                      val: counts.open,
                      tone: 'text-[#FCD34D]',
                      bg: 'bg-[#0F172A]/75 border-white/10',
                    },
                    {
                      label: 'In Progress',
                      val: counts.inProgress,
                      tone: 'text-[#60A5FA]',
                      bg: 'bg-[#0F172A]/75 border-white/10',
                    },
                    {
                      label: 'Closed',
                      val: counts.resolved,
                      tone: 'text-[#34D399]',
                      bg: 'bg-[#0F172A]/75 border-white/10',
                    },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className={`rounded-2xl border ${stat.bg} p-3`}
                    >
                      <p className="text-[0.65rem] font-bold tracking-wider text-[#94A3B8] uppercase">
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

                <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-3">
                  <AnalyticsChart
                    data={chartData}
                    animateBars={analyticsReached}
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="flex flex-col gap-3 rounded-3xl border border-white/12 bg-[#1E293B]/95 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)] backdrop-blur-xl lg:self-start">
              <CardHeader className="pb-1">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="font-heading text-base font-bold text-[#FFFFFF]">
                    Resolution & Team Workload
                  </CardTitle>
                  <span className="rounded-full bg-[#2563EB]/25 px-2.5 py-1 text-[0.7rem] font-bold text-[#93C5FD]">
                    <AnimatedNumber
                      value={resolutionRate}
                      active={analyticsReached}
                      suffix="% resolved"
                    />
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8]">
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
                          <span className="font-semibold text-[#FFFFFF]">
                            {team.team}
                          </span>
                          <span className="font-semibold tabular-nums text-[#CBD5E1]">
                            {team.assigned}/{team.capacity}
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#06B6D4] via-[#2563EB] to-[#8B5CF6] transition-[width] duration-700 ease-out"
                            style={{ width: analyticsReached ? `${pct}%` : '0%' }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#0F172A]/80 p-3.5 text-xs">
                  <p className="font-bold text-[#FFFFFF]">
                    {isLive
                      ? 'Synced with your live CampusFix workspace'
                      : 'Illustrative preview metrics'}
                  </p>
                  <p className="mt-0.5 text-[0.72rem] text-[#94A3B8]">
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
          dark
          className="bg-[#0F172A] py-18 md:py-24"
        >
          <div
            className="cf-story-card relative overflow-hidden rounded-[2rem] border border-[#4338CA]/30 bg-gradient-to-br from-[#172554] via-[#4338CA] to-[#8B5CF6] px-6 py-12 shadow-[0_28px_70px_-24px_rgba(23,37,84,0.38)] transition-transform duration-200 hover:-translate-y-0.5 md:px-12 md:py-16"
            style={{
              backgroundImage:
                'linear-gradient(135deg, #172554 0%, #4338CA 52%, #8B5CF6 100%)',
            }}
          >
            <div
              className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-[#06B6D4]/22 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -right-24 -bottom-24 size-80 rounded-full bg-[#8B5CF6]/30 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative grid items-center gap-8 md:grid-cols-[1.2fr_0.8fr]">
              <div>
                <span className="cf-story-heading inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-3.5 py-1 text-[0.68rem] font-bold tracking-[0.18em] text-[#FFFFFF] uppercase backdrop-blur-md">
                  <Sparkles className="size-3 text-[#67E8F9]" />
                  07 // GET STARTED
                </span>
                <h2 className="cf-story-heading font-heading mt-4 text-3xl font-bold tracking-tight text-balance text-[#FFFFFF] md:text-4xl">
                  Let&apos;s Build a Smarter Campus Together.
                </h2>
                <p className="cf-story-desc mt-3 max-w-xl text-sm leading-relaxed text-[#E2E8F0] md:text-base">
                  One connected platform for reporting, tracking and resolving
                  classroom maintenance issues.
                </p>

                <div className="cf-story-cta mt-7 flex flex-col gap-3 sm:flex-row">
                  <Button
                    asChild
                    size="lg"
                    className="cf-magnetic-btn h-12 rounded-xl bg-[#FFFFFF] px-7 font-semibold text-[#172554] shadow-[0_12px_28px_-8px_rgba(15,23,42,0.35)] hover:bg-[#EFF6FF]"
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
                    className="cf-magnetic-btn h-12 rounded-xl border-white/35 bg-white/10 px-7 font-semibold text-[#FFFFFF] backdrop-blur-sm hover:bg-white/20 hover:text-[#FFFFFF]"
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

      <footer className="relative z-10 overflow-x-clip border-t border-white/10 bg-[#0F172A] text-white">
        <RevealGroup threshold={0.05}>
          <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-12 md:grid-cols-[1.5fr_1fr_1fr_1fr] md:px-6">
            <ScrollReveal variant="text" grouped delayMs={0} className="space-y-3">
              <Link to="/" className="flex w-fit items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-[#4338CA] text-white shadow-sm shadow-[#2563EB]/30">
                  <Wrench className="size-4" />
                </span>
                <span className="font-semibold tracking-tight text-[#FFFFFF]">
                  CampusFix
                </span>
              </Link>
              <p className="max-w-xs text-xs leading-relaxed text-[#CBD5E1]">
                Smart campus issue reporting and maintenance management, keeping
                every classroom operational.
              </p>
              <Badge
                variant="outline"
                className="border-dashed border-white/25 bg-white/10 text-[0.65rem] text-[#CBD5E1]"
              >
                Connected to the CampusFix API
              </Badge>
            </ScrollReveal>

            <ScrollReveal variant="text" grouped delayMs={90}>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#FFFFFF] uppercase">
                Product
              </p>
              <ul className="mt-3 space-y-2 text-xs text-[#CBD5E1]">
                <li>
                  <Link className="transition-colors hover:text-[#FFFFFF]" to="/report">
                    Report an issue
                  </Link>
                </li>
                <li>
                  <Link className="transition-colors hover:text-[#FFFFFF]" to="/track">
                    Track a ticket
                  </Link>
                </li>
                <li>
                  <Link className="transition-colors hover:text-[#FFFFFF]" to="/student">
                    Student dashboard
                  </Link>
                </li>
                <li>
                  <Link className="transition-colors hover:text-[#FFFFFF]" to="/admin">
                    Admin dashboard
                  </Link>
                </li>
              </ul>
            </ScrollReveal>

            <ScrollReveal variant="text" grouped delayMs={170}>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#FFFFFF] uppercase">
                Operations
              </p>
              <ul className="mt-3 space-y-2 text-xs text-[#CBD5E1]">
                <li>
                  <Link
                    className="transition-colors hover:text-[#FFFFFF]"
                    to="/staff/login"
                  >
                    Staff portal
                  </Link>
                </li>
                <li>
                  <Link
                    className="transition-colors hover:text-[#FFFFFF]"
                    to="/admin/login"
                  >
                    Administrator portal
                  </Link>
                </li>
                <li>
                  <Link className="transition-colors hover:text-[#FFFFFF]" to="/staff">
                    Staff dashboard
                  </Link>
                </li>
                <li>Maintenance teams</li>
                <li>Facilities planning</li>
              </ul>
            </ScrollReveal>

            <ScrollReveal variant="text" grouped delayMs={250}>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#FFFFFF] uppercase">
                Contact
              </p>
              <ul className="mt-3 space-y-2 text-xs text-[#CBD5E1]">
                <li className="flex items-center gap-2">
                  <Mail className="size-3.5 text-[#67E8F9]" />
                  support@campusfix.demo
                </li>
                <li>Mon–Fri · 8:00–18:00</li>
                <li>Emergency: campus security</li>
                <li>
                  <Link
                    className="transition-colors hover:text-[#FFFFFF]"
                    to="/student/login"
                  >
                    Sign in
                  </Link>
                </li>
              </ul>
            </ScrollReveal>
          </div>

          <ScrollReveal variant="text" grouped delayMs={320} className="border-t border-white/10">
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-[#94A3B8] sm:flex-row sm:items-center sm:justify-between md:px-6">
              <p>© 2026 CampusFix · Smart campus maintenance</p>
              <p>Live reporting · Tracked maintenance</p>
            </div>
          </ScrollReveal>
        </RevealGroup>
      </footer>
    </div>
  )
}
