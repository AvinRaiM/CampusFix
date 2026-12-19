import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  GripHorizontal,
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

export default function HorizontalFeatureGallery() {
  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const dragStateRef = useRef<{
    dragging: boolean
    startX: number
    startScrollLeft: number
  }>({ dragging: false, startX: 0, startScrollLeft: 0 })

  const [activeIndex, setActiveIndex] = useState(0)
  const [draggingUi, setDraggingUi] = useState(false)

  const scrollToSlide = (idx: number) => {
    const clamped = Math.max(0, Math.min(GALLERY_SLIDES.length - 1, idx))
    setActiveIndex(clamped)
    const el = scrollerRef.current
    if (!el) return
    const child = el.children[clamped] as HTMLElement | undefined
    if (child) {
      el.scrollTo({
        left: child.offsetLeft,
        behavior: 'smooth',
      })
    }
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return
    const target = event.target as HTMLElement | null
    if (target?.closest('a, button')) return
    const el = scrollerRef.current
    if (!el) return
    dragStateRef.current = {
      dragging: true,
      startX: event.clientX,
      startScrollLeft: el.scrollLeft,
    }
    setDraggingUi(true)
    el.setPointerCapture(event.pointerId)
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.dragging) return
    const el = scrollerRef.current
    if (!el) return
    const delta = event.clientX - dragStateRef.current.startX
    el.scrollLeft = dragStateRef.current.startScrollLeft - delta
  }

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.dragging) return
    dragStateRef.current.dragging = false
    setDraggingUi(false)
    const el = scrollerRef.current
    if (el && el.hasPointerCapture(event.pointerId)) {
      el.releasePointerCapture(event.pointerId)
    }
    handleScrollSync()
  }

  const handleScrollSync = () => {
    const el = scrollerRef.current
    if (!el) return
    const center = el.scrollLeft + el.clientWidth * 0.35
    let bestIdx = 0
    let bestDist = Number.POSITIVE_INFINITY
    for (let i = 0; i < el.children.length; i += 1) {
      const child = el.children[i] as HTMLElement
      const dist = Math.abs(child.offsetLeft - center + child.offsetWidth * 0.25)
      if (dist < bestDist) {
        bestDist = dist
        bestIdx = i
      }
    }
    setActiveIndex(bestIdx)
  }

  return (
    <div className="space-y-5">
      {/* Top interactive navigation pills & drag hint */}
      <div className="flex flex-wrap items-center justify-between gap-3">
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
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#0F9D9A] text-white shadow-[0_6px_16px_-6px_rgba(37,99,235,0.45)]'
                    : 'border border-[#E2E8F0] bg-[#FFFFFF] text-[#102A43] hover:border-[#0F9D9A] hover:bg-[#EAF2FF]'
                }`}
              >
                <span className="mr-1.5 opacity-75">{slide.indexLabel}</span>
                <span className="hidden sm:inline">{slide.title.replace(' Preview', '')}</span>
                <span className="sm:hidden">{slide.title.split(' ')[0]}</span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 text-[0.7rem] font-medium text-[#64748B] md:inline-flex">
            <GripHorizontal className="size-3.5 text-[#2563EB]" />
            Drag or scroll horizontally
          </span>
          <button
            type="button"
            onClick={() => scrollToSlide(activeIndex - 1)}
            disabled={activeIndex === 0}
            aria-label="Previous feature preview"
            className="flex size-8 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] text-[#102A43] transition-colors hover:border-[#0F9D9A] hover:bg-[#EAF2FF] disabled:opacity-40"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollToSlide(activeIndex + 1)}
            disabled={activeIndex === GALLERY_SLIDES.length - 1}
            aria-label="Next feature preview"
            className="flex size-8 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] text-[#102A43] transition-colors hover:border-[#0F9D9A] hover:bg-[#EAF2FF] disabled:opacity-40"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      {/* Horizontal pointer-draggable track */}
      <div
        ref={scrollerRef}
        onScroll={handleScrollSync}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={`flex gap-5 overflow-x-auto pb-4 [scrollbar-width:thin] ${
          draggingUi
            ? 'cursor-grabbing select-none'
            : 'cursor-grab snap-x snap-mandatory'
        }`}
      >
        {GALLERY_SLIDES.map((slide) => (
          <article
            key={slide.id}
            className="flex w-[84vw] shrink-0 snap-start flex-col justify-between rounded-3xl border border-[#E2E8F0] bg-white/92 p-6 shadow-[0_18px_46px_-22px_rgba(16,42,67,0.16)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-[#0F9D9A]/60 sm:w-[430px] lg:w-[460px]"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-[#EAF2FF] px-3 py-1 text-[0.65rem] font-bold tracking-[0.16em] text-[#2563EB] uppercase">
                  {slide.indexLabel} · {slide.tag}
                </span>
                <span className="size-2 rounded-full bg-[#0F9D9A]" />
              </div>

              <h3 className="font-heading mt-4 text-lg font-bold text-[#102A43]">
                {slide.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                {slide.summary}
              </p>

              {/* Dedicated slide preview visual */}
              <div className="mt-5 rounded-2xl border border-[#2563EB]/12 bg-[#EAF2FF]/80 p-4">
                {slide.id === 'student' ? (
                  <div className="flex items-center gap-4">
                    <PortalIllustration3D role="student" />
                    <div className="flex-1 space-y-2 text-xs">
                      <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 shadow-xs">
                        <span className="font-semibold text-[#102A43]">
                          Submit Issue
                        </span>
                        <span className="text-[0.65rem] font-semibold text-[#0F9D9A]">
                          Photo + Room
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 shadow-xs">
                        <span className="font-semibold text-[#102A43]">
                          Status Timeline
                        </span>
                        <span className="text-[0.65rem] font-semibold text-emerald-600">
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
                      <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 shadow-xs">
                        <span className="flex items-center gap-1.5 font-semibold text-[#102A43]">
                          <Wrench className="size-3.5 text-[#F4B942]" />
                          Assigned Queue
                        </span>
                        <span className="text-[0.65rem] font-semibold text-[#2563EB]">
                          Prioritized
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 shadow-xs">
                        <span className="font-semibold text-[#102A43]">
                          Resolution Update
                        </span>
                        <span className="text-[0.65rem] font-semibold text-[#1D4ED8]">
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
                      <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 shadow-xs">
                        <span className="flex items-center gap-1.5 font-semibold text-[#102A43]">
                          <ShieldCheck className="size-3.5 text-[#1D4ED8]" />
                          Team Dispatch
                        </span>
                        <span className="text-[0.65rem] font-semibold text-[#2563EB]">
                          Role Control
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 shadow-xs">
                        <span className="font-semibold text-[#102A43]">
                          Campus Analytics
                        </span>
                        <span className="text-[0.65rem] font-semibold text-[#0F9D9A]">
                          Overview
                        </span>
                      </div>
                    </div>
                  </div>
                ) : null}

                {slide.id === 'classroom' ? (
                  <div className="flex max-h-44 items-center justify-center overflow-hidden rounded-xl bg-white/80 p-2">
                    <div className="scale-90">
                      <CtaCampusMiniScene />
                    </div>
                  </div>
                ) : null}

                {slide.id === 'workflow' ? (
                  <div className="grid grid-cols-2 gap-2 text-[0.7rem] font-semibold text-[#102A43]">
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
                          className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-xs"
                        >
                          <StIcon className="size-3.5 text-[#2563EB]" />
                          <span>{st.label}</span>
                        </div>
                      )
                    })}
                  </div>
                ) : null}
              </div>
            </div>

            {slide.to && slide.cta ? (
              <Link
                to={slide.to}
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] transition-colors hover:text-[#1D4ED8]"
              >
                {slide.cta}
                <ArrowRight className="size-3.5" />
              </Link>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  )
}
