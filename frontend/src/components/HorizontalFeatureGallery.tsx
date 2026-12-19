import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Layers3,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  CtaCampusMiniScene,
  PortalIllustration3D,
} from '@/components/SmartCampusVisuals'

type GallerySlideId =
  | 'student'
  | 'staff'
  | 'admin'
  | 'classroom'
  | 'workflow'

const GALLERY_SLIDES: {
  id: GallerySlideId
  indexLabel: string
  title: string
  tag: string
  summary: string
  to?: string
  cta?: string
}[] = [
  {
    id: 'student',
    indexLabel: '01',
    title: 'Student Portal Preview',
    tag: 'REPORTING & TRACKING',
    summary:
      'Students submit classroom complaints with room numbers and photo uploads, then track status timestamps cleanly.',
    to: '/student/login',
    cta: 'Student login',
  },
  {
    id: 'staff',
    indexLabel: '02',
    title: 'Staff Portal Preview',
    tag: 'REPAIR EXECUTION',
    summary:
      'Maintenance staff inspect assigned work, review uploaded damage photos, and update repair progress from the field.',
  },
  {
    id: 'admin',
    indexLabel: '03',
    title: 'Admin Portal Preview',
    tag: 'OPERATIONS CONSOLE',
    summary:
      'Administrators coordinate staff teams, monitor open tickets, audit turnaround times, and oversee campus resolution rates.',
  },
  {
    id: 'classroom',
    indexLabel: '04',
    title: 'Smart Classroom Illustration',
    tag: 'SPATIAL MAPPING',
    summary:
      'Connected classroom layout mapping electrical fixtures, furniture, projection systems, and general facilities.',
    to: '/report',
    cta: 'Report an issue',
  },
  {
    id: 'workflow',
    indexLabel: '05',
    title: 'Maintenance Workflow',
    tag: 'END-TO-END LIFECYCLE',
    summary:
      'Every complaint progresses through Report → Assign → Repair → Confirm with notifications and reopen verification.',
    to: '/track',
    cta: 'Track complaint',
  },
]

const STICKY_TOP_OFFSET = 96

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}

export default function HorizontalFeatureGallery() {
  const runwayRef = useRef<HTMLDivElement | null>(null)
  const stickyRef = useRef<HTMLDivElement | null>(null)
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)
  const progressBarRef = useRef<HTMLDivElement | null>(null)

  const maxTranslateRef = useRef(0)
  const runwayHeightRef = useRef<number | null>(null)

  const [activeIndex, setActiveIndex] = useState(0)
  const [runwayHeight, setRunwayHeight] = useState<number | undefined>(undefined)
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )

  useEffect(() => {
    if (typeof window === 'undefined') return
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReducedMotion(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const applyTransform = useCallback(() => {
    const runwayEl = runwayRef.current
    const trackEl = trackRef.current
    if (!runwayEl || !trackEl) return

    const maxTranslate = maxTranslateRef.current
    if (maxTranslate <= 0) {
      trackEl.style.transform = 'translate3d(0, 0, 0)'
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = 'scaleX(0)'
      }
      setActiveIndex(0)
      return
    }

    const rect = runwayEl.getBoundingClientRect()
    const totalScrollable = Math.max(1, runwayEl.offsetHeight - (stickyRef.current?.offsetHeight ?? 480) - 48)
    const scrolled = clamp(STICKY_TOP_OFFSET - rect.top, 0, totalScrollable)
    const progress = clamp(scrolled / totalScrollable, 0, 1)
    const translateX = progress * maxTranslate

    trackEl.style.transform = `translate3d(-${translateX.toFixed(1)}px, 0, 0)`
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`
    }

    const nextIdx = Math.min(
      GALLERY_SLIDES.length - 1,
      Math.round(progress * (GALLERY_SLIDES.length - 1)),
    )
    setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx))
  }, [])

  useEffect(() => {
    if (reducedMotion) return
    const runwayEl = runwayRef.current
    const stickyEl = stickyRef.current
    const viewportEl = viewportRef.current
    const trackEl = trackRef.current
    if (!runwayEl || !stickyEl || !viewportEl || !trackEl) return

    let rafId = 0

    const measure = () => {
      const maxTranslate = Math.max(0, trackEl.scrollWidth - viewportEl.clientWidth)
      maxTranslateRef.current = maxTranslate

      const stickyHeight = stickyEl.offsetHeight
      const desiredHeight = Math.ceil(stickyHeight + maxTranslate + 48)

      if (runwayHeightRef.current !== desiredHeight) {
        runwayHeightRef.current = desiredHeight
        setRunwayHeight(desiredHeight)
      }

      applyTransform()
    }

    const scheduleSync = () => {
      if (rafId) return
      rafId = window.requestAnimationFrame(() => {
        rafId = 0
        applyTransform()
      })
    }

    measure()

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => measure())
        : null
    resizeObserver?.observe(viewportEl)
    resizeObserver?.observe(trackEl)

    window.addEventListener('scroll', scheduleSync, { passive: true })
    window.addEventListener('resize', measure, { passive: true })

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      resizeObserver?.disconnect()
      window.removeEventListener('scroll', scheduleSync)
      window.removeEventListener('resize', measure)
    }
  }, [reducedMotion, applyTransform])

  const scrollToSlide = useCallback(
    (idx: number) => {
      const clamped = clamp(idx, 0, GALLERY_SLIDES.length - 1)
      setActiveIndex(clamped)

      if (reducedMotion) return
      const runwayEl = runwayRef.current
      const stickyEl = stickyRef.current
      if (!runwayEl || !stickyEl) return

      const progress = clamped / Math.max(1, GALLERY_SLIDES.length - 1)
      const totalScrollable = Math.max(1, runwayEl.offsetHeight - stickyEl.offsetHeight - 48)
      const runwayTop = runwayEl.getBoundingClientRect().top + window.scrollY
      const targetY = runwayTop - STICKY_TOP_OFFSET + progress * totalScrollable

      window.scrollTo({ top: targetY, behavior: 'smooth' })
    },
    [reducedMotion],
  )

  const renderCardContent = (slide: (typeof GALLERY_SLIDES)[number]) => (
    <article
      key={slide.id}
      className={
        reducedMotion
          ? 'flex flex-col justify-between rounded-3xl border border-[rgba(148,163,184,0.25)] bg-[#1E2B4A] p-6 shadow-[0_18px_46px_-22px_rgba(0,0,0,0.5)]'
          : 'flex w-[82vw] max-w-[460px] shrink-0 flex-col justify-between rounded-3xl border border-[rgba(148,163,184,0.25)] bg-[#1E2B4A] p-6 shadow-[0_18px_46px_-22px_rgba(0,0,0,0.5)] transition-colors duration-300 hover:border-[#06B6D4]/60 sm:w-[430px] lg:w-[460px]'
      }
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full border border-[#60A5FA]/25 bg-[#172554] px-3 py-1 text-[0.65rem] font-bold tracking-[0.16em] text-[#60A5FA] uppercase">
            {slide.indexLabel} · {slide.tag}
          </span>
          <span className="size-2 rounded-full bg-[#06B6D4]" />
        </div>

        <h3 className="font-heading mt-4 text-lg font-bold text-[#FFFFFF]">
          {slide.title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
          {slide.summary}
        </p>

        {/* Dedicated slide preview visual */}
        <div className="mt-5 rounded-2xl border border-[rgba(148,163,184,0.2)] bg-[#172554]/80 p-4">
          {slide.id === 'student' ? (
            <div className="flex items-center gap-4">
              <PortalIllustration3D role="student" />
              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#243456] px-3 py-2 shadow-xs">
                  <span className="font-semibold text-[#FFFFFF]">
                    Submit Issue
                  </span>
                  <span className="text-[0.65rem] font-semibold text-[#67E8F9]">
                    Photo + Room
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#243456] px-3 py-2 shadow-xs">
                  <span className="font-semibold text-[#FFFFFF]">
                    Status Timeline
                  </span>
                  <span className="text-[0.65rem] font-semibold text-[#34D399]">
                    Confirmed
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          {slide.id === 'staff' ? (
            <div className="flex items-center gap-4">
              <PortalIllustration3D role="staff" />
              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#243456] px-3 py-2 shadow-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-[#FFFFFF]">
                    <Wrench className="size-3.5 text-[#F4B942]" />
                    Assigned Queue
                  </span>
                  <span className="text-[0.65rem] font-semibold text-[#60A5FA]">
                    Prioritized
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#243456] px-3 py-2 shadow-xs">
                  <span className="font-semibold text-[#FFFFFF]">
                    Resolution Update
                  </span>
                  <span className="text-[0.65rem] font-semibold text-[#C4B5FD]">
                    Field Notes
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          {slide.id === 'admin' ? (
            <div className="flex items-center gap-4">
              <PortalIllustration3D role="admin" />
              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#243456] px-3 py-2 shadow-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-[#FFFFFF]">
                    <ShieldCheck className="size-3.5 text-[#60A5FA]" />
                    Team Dispatch
                  </span>
                  <span className="text-[0.65rem] font-semibold text-[#60A5FA]">
                    Role Control
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#243456] px-3 py-2 shadow-xs">
                  <span className="font-semibold text-[#FFFFFF]">
                    Campus Analytics
                  </span>
                  <span className="text-[0.65rem] font-semibold text-[#67E8F9]">
                    Overview
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          {slide.id === 'classroom' ? (
            <div className="flex max-h-44 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#243456]/70 p-2">
              <div className="scale-90">
                <CtaCampusMiniScene />
              </div>
            </div>
          ) : null}

          {slide.id === 'workflow' ? (
            <div className="grid grid-cols-2 gap-2 text-[0.7rem] font-semibold text-[#FFFFFF]">
              {[
                { label: '01 Report', icon: ClipboardCheck },
                { label: '02 Assign', icon: Layers3 },
                { label: '03 Repair', icon: Wrench },
                { label: '04 Confirm', icon: CheckCircle2 },
              ].map((st) => {
                const StIcon = st.icon
                return (
                  <div
                    key={st.label}
                    className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#243456] px-2.5 py-2 shadow-xs"
                  >
                    <StIcon className="size-3.5 text-[#60A5FA]" />
                    <span>{st.label}</span>
                  </div>
                )
              })}
            </div>
          ) : null}
        </div>
      </div>

      {slide.to && slide.cta ? (
        <div className="mt-5 flex items-center justify-end border-t border-white/10 pt-3">
          <Link
            to={slide.to}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#60A5FA] transition-colors hover:text-[#67E8F9]"
          >
            {slide.cta}
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      ) : null}
    </article>
  )

  if (reducedMotion) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap gap-1.5">
          {GALLERY_SLIDES.map((slide, idx) => {
            const active = idx === activeIndex
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => scrollToSlide(idx)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#4338CA] text-white shadow-[0_6px_16px_-6px_rgba(67,56,202,0.45)]'
                    : 'border border-[#34445F] bg-[#1C2942] text-[#CBD5E1] hover:border-[#22D3EE]/60 hover:bg-[#202F4B] hover:text-[#F8FAFC]'
                }`}
              >
                <span className="mr-1.5 opacity-75">{slide.indexLabel}</span>
                <span className="hidden sm:inline">{slide.title.replace(' Preview', '')}</span>
                <span className="sm:hidden">{slide.title.split(' ')[0]}</span>
              </button>
            )
          })}
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {GALLERY_SLIDES.map(renderCardContent)}
        </div>
      </div>
    )
  }

  return (
    <div
      ref={runwayRef}
      style={runwayHeight ? { height: `${runwayHeight}px` } : undefined}
      className="relative"
    >
      <div
        ref={stickyRef}
        className="sticky top-24 space-y-5 py-2"
      >
        {/* Synchronized navigation pills (no manual horizontal scroll hints or arrows) */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {GALLERY_SLIDES.map((slide, idx) => {
              const active = idx === activeIndex
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  aria-pressed={active}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[#4338CA] text-white shadow-[0_6px_16px_-6px_rgba(67,56,202,0.45)]'
                      : 'border border-[#34445F] bg-[#1C2942] text-[#CBD5E1] hover:border-[#22D3EE]/60 hover:bg-[#202F4B] hover:text-[#F8FAFC]'
                  }`}
                >
                  <span className="mr-1.5 opacity-75">{slide.indexLabel}</span>
                  <span className="hidden sm:inline">
                    {slide.title.replace(' Preview', '')}
                  </span>
                  <span className="sm:hidden">{slide.title.split(' ')[0]}</span>
                </button>
              )
            })}
          </div>

          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              ref={progressBarRef}
              className="h-full origin-left rounded-full bg-gradient-to-r from-[#06B6D4] via-[#2563EB] to-[#8B5CF6] will-change-transform"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </div>

        {/* Scroll-driven horizontal track (clipped, no scrollbar) */}
        <div ref={viewportRef} className="overflow-hidden">
          <div
            ref={trackRef}
            className="flex w-max gap-5 will-change-transform"
            style={{ transform: 'translate3d(0, 0, 0)' }}
          >
            {GALLERY_SLIDES.map(renderCardContent)}
          </div>
        </div>
      </div>
    </div>
  )
}
