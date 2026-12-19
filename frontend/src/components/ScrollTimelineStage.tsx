import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import {
  ClassroomObjectIcon,
  type ClassroomObjectKind,
} from '@/components/Preloader'
import { cn } from '@/lib/utils'

const TIMELINE_TRAVELLERS: {
  id: string
  kind: ClassroomObjectKind
  label: string
  lagPx: number
  mobileHidden?: boolean
}[] = [
  { id: 'traveller-bulb', kind: 'bulb', label: 'Lighting', lagPx: 0 },
  { id: 'traveller-fan', kind: 'fan', label: 'Fan & Electrical', lagPx: 220 },
  {
    id: 'traveller-chair',
    kind: 'chair',
    label: 'Furniture',
    lagPx: 480,
    mobileHidden: true,
  },
  {
    id: 'traveller-projector',
    kind: 'projector',
    label: 'Projector & AV',
    lagPx: 760,
    mobileHidden: true,
  },
]

type SectionSide = 'left' | 'right'

type SectionRegistration = {
  index: number
  side: SectionSide
  sectionEl: HTMLElement
  anchorEl: HTMLElement
  nodeEl: HTMLElement
}

type TimelineContextValue = {
  registerSection: (entry: SectionRegistration) => () => void
}

const TimelineContext = createContext<TimelineContextValue | null>(null)

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

type ScrollTimelineStageProps = {
  children: ReactNode
  onSectionReachChange?: (index: number, reached: boolean) => void
}

export function ScrollTimelineStage({
  children,
  onSectionReachChange,
}: ScrollTimelineStageProps) {
  const uid = useId().replace(/:/g, '')
  const mainRef = useRef<HTMLElement | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const basePathRef = useRef<SVGPathElement | null>(null)
  const glowPathRef = useRef<SVGPathElement | null>(null)
  const activePathRef = useRef<SVGPathElement | null>(null)
  const leadOuterRef = useRef<SVGCircleElement | null>(null)
  const leadCoreRef = useRef<SVGCircleElement | null>(null)
  const trailSparkRef = useRef<SVGCircleElement | null>(null)
  const accentSparkRef = useRef<SVGCircleElement | null>(null)
  const travellerRefs = useRef<(HTMLDivElement | null)[]>([])

  const registryRef = useRef<Map<number, SectionRegistration>>(new Map())
  const scheduleMeasureRef = useRef<(() => void) | null>(null)
  const onReachRef = useRef(onSectionReachChange)
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion)

  useEffect(() => {
    onReachRef.current = onSectionReachChange
  }, [onSectionReachChange])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReducedMotion(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const registerSection = useCallback((entry: SectionRegistration) => {
    registryRef.current.set(entry.index, entry)
    scheduleMeasureRef.current?.()
    return () => {
      registryRef.current.delete(entry.index)
      scheduleMeasureRef.current?.()
    }
  }, [])

  useEffect(() => {
    const mainEl = mainRef.current
    const svgEl = svgRef.current
    const basePathEl = basePathRef.current
    const glowPathEl = glowPathRef.current
    const activePathEl = activePathRef.current
    if (!mainEl || !svgEl || !basePathEl || !glowPathEl || !activePathEl) return

    type MeasuredNode = {
      index: number
      x: number
      y: number
      len: number
      sectionTop: number
      sectionBottom: number
      sectionHeight: number
      entry: SectionRegistration
    }

    let nodes: MeasuredNode[] = []
    let totalLen = 0
    let ctaTargets: { x: number; y: number }[] = []
    const lastNotified = new Map<number, boolean>()
    let rafId = 0
    let needsMeasure = true

    const findPathLengthAtY = (
      path: SVGPathElement,
      minLen: number,
      maxLen: number,
      targetY: number,
    ) => {
      let lo = minLen
      let hi = maxLen
      for (let step = 0; step < 15; step += 1) {
        const mid = (lo + hi) * 0.5
        const pt = path.getPointAtLength(mid)
        if (pt.y < targetY) {
          lo = mid
        } else {
          hi = mid
        }
      }
      return (lo + hi) * 0.5
    }

    const measureGeometry = () => {
      needsMeasure = false
      const entries = Array.from(registryRef.current.values()).sort(
        (a, b) => a.index - b.index,
      )
      if (entries.length < 2) return

      const mainRect = mainEl.getBoundingClientRect()
      const w = mainEl.clientWidth
      const h = mainEl.scrollHeight
      svgEl.setAttribute('viewBox', `0 0 ${Math.max(1, w)} ${Math.max(1, h)}`)

      const ctaEl = mainEl.querySelector<HTMLElement>('[data-cta-destination]')
      if (ctaEl) {
        const cRect = ctaEl.getBoundingClientRect()
        const left = cRect.left - mainRect.left
        const top = cRect.top - mainRect.top
        const padX = Math.min(36, cRect.width * 0.14)
        const padY = Math.min(28, cRect.height * 0.18)
        ctaTargets = [
          // 01: upper-left (bulb)
          { x: left + padX, y: top + padY },
          // 02: upper-right (fan)
          { x: left + cRect.width - padX, y: top + padY },
          // 03: lower-left (chair)
          { x: left + padX, y: top + cRect.height - padY },
          // 04: lower-right (projector)
          { x: left + cRect.width - padX, y: top + cRect.height - padY },
        ]
      } else {
        ctaTargets = []
      }

      const isDesktop = window.innerWidth >= 768
      const rawPoints = entries.map((entry) => {
        const aRect = entry.anchorEl.getBoundingClientRect()
        const sRect = entry.sectionEl.getBoundingClientRect()
        const sectionTop = sRect.top - mainRect.top
        return {
          index: entry.index,
          x: aRect.left - mainRect.left + aRect.width * 0.5,
          y: aRect.top - mainRect.top + aRect.height * 0.5,
          sectionTop,
          sectionBottom: sectionTop + sRect.height,
          sectionHeight: sRect.height,
          entry,
        }
      })

      // Build continuous serpentine zigzag path with smooth rounded bends
      // sweeping across the clean boundary padding between alternating sections.
      let d = `M ${rawPoints[0].x.toFixed(1)} ${rawPoints[0].y.toFixed(1)}`
      for (let i = 0; i < rawPoints.length - 1; i += 1) {
        const p0 = rawPoints[i]
        const p1 = rawPoints[i + 1]
        const dx = p1.x - p0.x
        const dy = p1.y - p0.y

        if (Math.abs(dx) < 8) {
          d += ` L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`
          continue
        }

        const dir = dx > 0 ? 1 : -1
        const idealRadius = isDesktop ? 34 : 18
        const r = Math.min(idealRadius, Math.abs(dx) * 0.3, Math.max(8, dy * 0.14))

        // Sweep across right inside the empty seam between sections so the curve
        // never passes over section text, cards, or buttons.
        const seamY = clamp(
          p0.sectionBottom - (isDesktop ? 10 : 6),
          p0.y + r + 14,
          p1.y - r - 14,
        )

        const xTurnStart = p0.x + dir * r
        const xTurnEnd = p1.x - dir * r
        const midX = (xTurnStart + xTurnEnd) * 0.5
        const waveAmp = isDesktop ? 6 * (i % 2 === 0 ? -1 : 1) : 0

        d +=
          ` L ${p0.x.toFixed(1)} ${(seamY - r).toFixed(1)}` +
          ` Q ${p0.x.toFixed(1)} ${seamY.toFixed(1)}, ${xTurnStart.toFixed(1)} ${seamY.toFixed(1)}` +
          ` Q ${midX.toFixed(1)} ${(seamY + waveAmp).toFixed(1)}, ${xTurnEnd.toFixed(1)} ${seamY.toFixed(1)}` +
          ` Q ${p1.x.toFixed(1)} ${seamY.toFixed(1)}, ${p1.x.toFixed(1)} ${(seamY + r).toFixed(1)}` +
          ` L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`
      }

      basePathEl.setAttribute('d', d)
      glowPathEl.setAttribute('d', d)
      activePathEl.setAttribute('d', d)

      totalLen = activePathEl.getTotalLength()
      activePathEl.style.strokeDasharray = `${totalLen}`
      glowPathEl.style.strokeDasharray = `${totalLen}`

      let prevLen = 0
      nodes = rawPoints.map((pt, idx) => {
        const len =
          idx === 0
            ? 0
            : idx === rawPoints.length - 1
              ? totalLen
              : findPathLengthAtY(activePathEl, prevLen, totalLen, pt.y)
        prevLen = len
        return { ...pt, len }
      })
    }

    const updateStepItems = (
      sectionEl: HTMLElement,
      reached: boolean,
      subProgress: number,
    ) => {
      const items = sectionEl.querySelectorAll<HTMLElement>(
        '[data-step-threshold]',
      )
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i]
        const th = Number(item.dataset.stepThreshold || '0')
        const stepActive = reducedMotion || (reached && subProgress >= th)
        item.dataset.stepReached = stepActive ? 'true' : 'false'
      }

      const connectors = sectionEl.querySelectorAll<HTMLElement>(
        '[data-step-connector]',
      )
      for (let i = 0; i < connectors.length; i += 1) {
        const conn = connectors[i]
        const frac = reducedMotion
          ? 1
          : reached
            ? clamp(subProgress * 1.35, 0, 1)
            : 0
        conn.style.transform = `scaleX(${frac.toFixed(3)})`
      }
    }

    const updateParallax = (vh: number) => {
      const parallaxEls = mainEl.querySelectorAll<HTMLElement>(
        '[data-scroll-parallax]',
      )
      for (let i = 0; i < parallaxEls.length; i += 1) {
        const el = parallaxEls[i]
        if (reducedMotion) {
          el.style.setProperty('--cf-px-y', '0px')
          el.style.setProperty('--cf-px-rx', '0deg')
          continue
        }
        const rect = el.getBoundingClientRect()
        const centerRatio = clamp(
          (rect.top + rect.height * 0.5 - vh * 0.5) / Math.max(1, vh),
          -1,
          1,
        )
        el.style.setProperty('--cf-px-y', `${(centerRatio * -16).toFixed(1)}px`)
        el.style.setProperty(
          '--cf-px-rx',
          `${(centerRatio * 2.2).toFixed(2)}deg`,
        )
      }
    }

    const syncScroll = () => {
      rafId = 0
      if (needsMeasure || nodes.length === 0) {
        measureGeometry()
      }
      if (nodes.length < 2 || totalLen <= 0) return

      const vh = window.innerHeight
      const mainRect = mainEl.getBoundingClientRect()
      const firstNode = nodes[0]
      const lastNode = nodes[nodes.length - 1]

      let activeLen = totalLen
      let effectiveY = lastNode.y

      if (!reducedMotion) {
        const rawDocTargetY = vh * 0.65 - mainRect.top
        const bottomGap = mainRect.bottom - vh
        const bottomBoost =
          bottomGap < vh * 0.45 ? clamp(1 - bottomGap / (vh * 0.45), 0, 1) : 0
        const minTarget = firstNode.y + (window.scrollY > 4 ? 14 : 0)
        effectiveY = clamp(
          rawDocTargetY + (lastNode.y + 32 - rawDocTargetY) * bottomBoost,
          minTarget,
          lastNode.y,
        )

        activeLen = lastNode.len
        for (let i = 0; i < nodes.length - 1; i += 1) {
          const a = nodes[i]
          const b = nodes[i + 1]
          if (effectiveY <= b.y) {
            const span = Math.max(1, b.y - a.y)
            const t = clamp((effectiveY - a.y) / span, 0, 1)
            activeLen = a.len + (b.len - a.len) * t
            break
          }
        }
      }

      const dashOffset = Math.max(0, totalLen - activeLen)
      activePathEl.style.strokeDashoffset = `${dashOffset.toFixed(1)}`
      glowPathEl.style.strokeDashoffset = `${dashOffset.toFixed(1)}`

      // Move glowing tip orb & trailing energy particles along the zigzag curve
      const leadOuter = leadOuterRef.current
      const leadCore = leadCoreRef.current
      const trailSpark = trailSparkRef.current
      const accentSpark = accentSparkRef.current
      if (!reducedMotion && activeLen > 4) {
        const tipPt = activePathEl.getPointAtLength(activeLen)
        const sparkPt = activePathEl.getPointAtLength(Math.max(0, activeLen - 26))
        const accentPt = activePathEl.getPointAtLength(Math.max(0, activeLen - 54))
        const tipVisible = activeLen < totalLen - 2 ? '1' : '0.88'
        if (leadOuter) {
          leadOuter.setAttribute('cx', tipPt.x.toFixed(1))
          leadOuter.setAttribute('cy', tipPt.y.toFixed(1))
          leadOuter.style.opacity = tipVisible
        }
        if (leadCore) {
          leadCore.setAttribute('cx', tipPt.x.toFixed(1))
          leadCore.setAttribute('cy', tipPt.y.toFixed(1))
          leadCore.style.opacity = tipVisible
        }
        if (trailSpark) {
          trailSpark.setAttribute('cx', sparkPt.x.toFixed(1))
          trailSpark.setAttribute('cy', sparkPt.y.toFixed(1))
          trailSpark.style.opacity = activeLen > 30 ? '0.92' : '0'
        }
        if (accentSpark) {
          accentSpark.setAttribute('cx', accentPt.x.toFixed(1))
          accentSpark.setAttribute('cy', accentPt.y.toFixed(1))
          accentSpark.style.opacity = activeLen > 60 ? '0.82' : '0'
        }
      } else {
        if (leadOuter) leadOuter.style.opacity = '0'
        if (leadCore) leadCore.style.opacity = '0'
        if (trailSpark) trailSpark.style.opacity = '0'
        if (accentSpark) accentSpark.style.opacity = '0'
      }

      // Move all four preloader maintenance illustrations along the exact SVG
      // zigzag curve, and stagger-guide all four smoothly into the final CTA box.
      const bottomGap = mainRect.bottom - vh
      const rawEntry =
        !reducedMotion && activeLen >= lastNode.len - 2 && ctaTargets.length === 4
          ? clamp((vh * 0.56 - bottomGap) / (vh * 0.46), 0, 1)
          : 0

      for (let tIdx = 0; tIdx < TIMELINE_TRAVELLERS.length; tIdx += 1) {
        const el = travellerRefs.current[tIdx]
        if (!el) continue
        const cfg = TIMELINE_TRAVELLERS[tIdx]
        const dest = ctaTargets[tIdx]

        if (reducedMotion) {
          if (dest) {
            el.style.transform = `translate3d(${dest.x.toFixed(1)}px, ${dest.y.toFixed(1)}px, 0) translate(-50%, -50%)`
            el.style.opacity = '1'
          } else {
            const frac = (tIdx + 1) / (TIMELINE_TRAVELLERS.length + 1)
            const pt = activePathEl.getPointAtLength(totalLen * frac)
            el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -50%)`
            el.style.opacity = '0.92'
          }
        } else if (dest && rawEntry > 0) {
          const staggerStart = tIdx * 0.14
          const localT = clamp((rawEntry - staggerStart) / (1 - staggerStart), 0, 1)
          if (localT > 0) {
            const pathStartDist = clamp(lastNode.len - cfg.lagPx, 0, totalLen)
            const startPt = activePathEl.getPointAtLength(pathStartDist)
            const ctrlX = (startPt.x + dest.x) * 0.5
            const ctrlY = Math.min(startPt.y, dest.y) - (32 + tIdx * 10)
            const u = 1 - localT
            const x =
              u * u * startPt.x + 2 * u * localT * ctrlX + localT * localT * dest.x
            const y =
              u * u * startPt.y + 2 * u * localT * ctrlY + localT * localT * dest.y
            el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`
            el.style.opacity = '1'
          } else {
            const dist = activeLen - cfg.lagPx
            if (dist >= 4) {
              const clampedDist = Math.min(totalLen, dist)
              const pt = activePathEl.getPointAtLength(clampedDist)
              el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -50%)`
              el.style.opacity = dist < 44 ? ((dist - 4) / 40).toFixed(2) : '1'
            } else {
              el.style.opacity = '0'
            }
          }
        } else {
          const dist = activeLen - cfg.lagPx
          if (dist >= 4) {
            const clampedDist = Math.min(totalLen, dist)
            const pt = activePathEl.getPointAtLength(clampedDist)
            el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -50%)`
            el.style.opacity = dist < 44 ? ((dist - 4) / 40).toFixed(2) : '1'
          } else {
            el.style.opacity = '0'
          }
        }
      }

      for (let i = 0; i < nodes.length; i += 1) {
        const node = nodes[i]
        const { sectionEl, nodeEl } = node.entry
        const lineReached =
          reducedMotion || i === 0 || activeLen >= node.len - 22

        nodeEl.dataset.active = lineReached ? 'true' : 'false'

        const sectionRect = sectionEl.getBoundingClientRect()
        const currentlyReached = sectionEl.dataset.reached === 'true'
        let nextReached = currentlyReached
        if (lineReached) {
          nextReached = true
        } else if (sectionRect.top > vh * 0.8) {
          nextReached = false
        }

        sectionEl.dataset.reached = nextReached ? 'true' : 'false'

        const subSpan = Math.max(160, node.sectionHeight * 0.56)
        const subProgress = reducedMotion
          ? 1
          : clamp((effectiveY - node.y + 42) / subSpan, 0, 1)
        sectionEl.style.setProperty(
          '--cf-section-progress',
          subProgress.toFixed(3),
        )
        updateStepItems(sectionEl, nextReached, subProgress)

        if (lastNotified.get(node.index) !== nextReached) {
          lastNotified.set(node.index, nextReached)
          onReachRef.current?.(node.index, nextReached)
        }
      }

      updateParallax(vh)
    }

    const requestSync = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(syncScroll)
      }
    }

    const requestMeasure = () => {
      needsMeasure = true
      requestSync()
    }

    scheduleMeasureRef.current = requestMeasure

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => requestMeasure())
        : null
    resizeObserver?.observe(mainEl)

    window.addEventListener('scroll', requestSync, { passive: true })
    window.addEventListener('resize', requestMeasure, { passive: true })

    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => requestMeasure())
    }

    requestMeasure()

    return () => {
      scheduleMeasureRef.current = null
      if (rafId) window.cancelAnimationFrame(rafId)
      resizeObserver?.disconnect()
      window.removeEventListener('scroll', requestSync)
      window.removeEventListener('resize', requestMeasure)
    }
  }, [reducedMotion])

  return (
    <TimelineContext.Provider value={{ registerSection }}>
      <main ref={mainRef} className="relative z-10 overflow-x-clip">
        {/* Continuous Alternating Zigzag SVG Connecting Path */}
        <svg
          ref={svgRef}
          className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={`${uid}-zigzag-grad`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="45%" stopColor="#4338CA" />
              <stop offset="80%" stopColor="#06B6D4" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
            <radialGradient id={`${uid}-tip-glow`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.72" />
              <stop offset="55%" stopColor="#2563EB" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#4338CA" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle blueprint guide path */}
          <path
            ref={basePathRef}
            fill="none"
            stroke="#2563EB"
            strokeOpacity="0.22"
            strokeWidth="2.5"
            strokeDasharray="5 7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Soft teal active outer glow */}
          <path
            ref={glowPathRef}
            fill="none"
            stroke="#2563EB"
            strokeOpacity="0.28"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Primary continuous zigzag gradient conduit */}
          <path
            ref={activePathRef}
            fill="none"
            stroke={`url(#${uid}-zigzag-grad)`}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Moving light particles traveling along the zigzag path */}
          <circle
            ref={leadOuterRef}
            r="14"
            fill={`url(#${uid}-tip-glow)`}
            style={{ opacity: 0 }}
          />
          <circle
            ref={accentSparkRef}
            r="2.4"
            fill="#8B5CF6"
            style={{ opacity: 0 }}
          />
          <circle
            ref={trailSparkRef}
            r="2.8"
            fill="#06B6D4"
            style={{ opacity: 0 }}
          />
          <circle
            ref={leadCoreRef}
            r="4.4"
            fill="#FFFFFF"
            stroke="#4338CA"
            strokeWidth="2"
            style={{ opacity: 0 }}
          />
        </svg>

        {/* Scroll-driven preloader maintenance illustrations travelling along the zigzag path */}
        <div
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          aria-hidden="true"
        >
          {TIMELINE_TRAVELLERS.map((traveller, idx) => (
            <div
              key={traveller.id}
              ref={(el) => {
                travellerRefs.current[idx] = el
              }}
              style={{ opacity: 0 }}
              className={cn(
                'absolute top-0 left-0 flex size-11 items-center justify-center rounded-full border-2 border-[#06B6D4] bg-[#FFFFFF] p-1.5 shadow-[0_0_20px_rgba(6,182,212,0.55),0_6px_16px_rgba(0,0,0,0.35)] transition-opacity duration-150 will-change-transform sm:size-14 sm:p-2',
                traveller.mobileHidden && 'hidden sm:flex',
              )}
            >
              <ClassroomObjectIcon kind={traveller.kind} />
            </div>
          ))}
        </div>

        {children}
      </main>
    </TimelineContext.Provider>
  )
}

type TimelineSectionProps = {
  index: number
  side?: SectionSide
  stepLabel?: string
  id?: string
  children: ReactNode
  className?: string
  nodeLabel?: string
  nodeOffsetClass?: string
  dark?: boolean
}

export function TimelineSection({
  index,
  side = index % 2 === 0 ? 'left' : 'right',
  stepLabel,
  id,
  children,
  className,
  nodeLabel,
  nodeOffsetClass = 'top-14 md:top-18',
  dark = false,
}: TimelineSectionProps) {
  const ctx = useContext(TimelineContext)
  const sectionRef = useRef<HTMLElement | null>(null)
  const anchorRef = useRef<HTMLSpanElement | null>(null)
  const nodeRef = useRef<HTMLSpanElement | null>(null)

  useEffect(() => {
    if (!ctx) return
    const sectionEl = sectionRef.current
    const anchorEl = anchorRef.current
    const nodeEl = nodeRef.current
    if (!sectionEl || !anchorEl || !nodeEl) return

    return ctx.registerSection({
      index,
      side,
      sectionEl,
      anchorEl,
      nodeEl,
    })
  }, [ctx, index, side])

  const isRight = side === 'right'
  const badgeNumber = stepLabel ?? String(index + 1).padStart(2, '0')

  return (
    <section
      ref={sectionRef}
      id={id}
      data-reached={index === 0 ? 'true' : 'false'}
      className={cn('cf-story-section relative', className)}
    >
      <div className="relative mx-auto w-full max-w-7xl px-3 sm:px-4 md:px-6">
        <div
          className={cn(
            'relative',
            isRight
              ? 'pr-10 pl-2 sm:pr-14 sm:pl-0 md:pr-20'
              : 'pr-2 pl-10 sm:pr-0 sm:pl-14 md:pl-20',
          )}
        >
          {/* Glowing alternating node + numbered badge + directional inward arrow */}
          <span
            ref={nodeRef}
            data-active={index === 0 ? 'true' : 'false'}
            className={cn(
              'cf-story-node pointer-events-none absolute z-20 flex items-center gap-1.5',
              isRight
                ? 'right-0 flex-row-reverse sm:right-1 md:right-2'
                : 'left-0 flex-row sm:left-1 md:left-2',
              nodeOffsetClass,
            )}
            aria-hidden="true"
          >
            <span
              ref={anchorRef}
              className="cf-story-node-ring relative flex size-5 items-center justify-center rounded-full"
            >
              <span className="cf-story-node-core size-2 rounded-full" />
            </span>

            <span
              className={cn(
                'hidden rounded-md border px-1.5 py-0.5 text-[0.58rem] font-bold tracking-wider shadow-xs md:inline-block',
                dark
                  ? 'border-white/20 bg-[#1E293B] text-[#E2E8F0]'
                  : 'border-[#E2E8F0] bg-[#FFFFFF]/95 text-[#172554]',
              )}
            >
              {badgeNumber}
            </span>

            {/* Directional arrow pointing inward from left or right gutter */}
            <svg
              viewBox="0 0 20 10"
              className={cn(
                'cf-story-node-arrow hidden h-2.5 w-4 sm:block',
                dark && 'text-[#67E8F9]',
                isRight && 'rotate-180',
              )}
            >
              <path
                d="M1 5 H17 M13.5 1.5 L17.5 5 L13.5 8.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            {nodeLabel ? <span className="sr-only">{nodeLabel}</span> : null}
          </span>

          {children}
        </div>
      </div>
    </section>
  )
}
