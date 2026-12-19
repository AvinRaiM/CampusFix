import { useEffect, useRef, useState } from 'react'

type MotionState = {
  autoReveal: boolean
  reducedMotion: boolean
}

type MaskStamp = {
  x: number
  y: number
  progress: number
}

type SamplePoint = {
  x: number
  y: number
  covered: boolean
}

const SPOTLIGHT_RADIUS = 96
const COVER_RADIUS = 76
const STAMP_SPACING = 24
const MAX_STAMPS = 44

function getInitialMotionState(): MotionState {
  if (typeof window === 'undefined') {
    return { autoReveal: true, reducedMotion: false }
  }
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches
  const coarsePointer = window.matchMedia(
    '(hover: none), (pointer: coarse)',
  ).matches
  return {
    autoReveal: reducedMotion || coarsePointer,
    reducedMotion,
  }
}

function buildMaskLayer(
  x: number,
  y: number,
  radius: number,
  alpha: number,
): string {
  const a0 = alpha.toFixed(3)
  const a1 = (alpha * 0.92).toFixed(3)
  const a2 = (alpha * 0.42).toFixed(3)
  return `radial-gradient(circle ${radius.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, rgba(0,0,0,${a0}) 0%, rgba(0,0,0,${a1}) 38%, rgba(0,0,0,${a2}) 68%, rgba(0,0,0,0) 100%)`
}

type HeroCursorHeadingProps = {
  ready?: boolean
  onRevealComplete?: () => void
  align?: 'left' | 'center'
}

export default function HeroCursorHeading({
  ready = true,
  onRevealComplete,
  align = 'left',
}: HeroCursorHeadingProps) {
  const [motionState, setMotionState] = useState(getInitialMotionState)
  const [completed, setCompleted] = useState(false)

  const zoneRef = useRef<HTMLDivElement | null>(null)
  const headingRef = useRef<HTMLHeadingElement | null>(null)
  const phraseRefs = useRef<(HTMLSpanElement | null)[]>([])
  const glowRef = useRef<HTMLSpanElement | null>(null)
  const ringRef = useRef<HTMLSpanElement | null>(null)
  const dotRef = useRef<HTMLSpanElement | null>(null)
  const onCompleteRef = useRef(onRevealComplete)

  useEffect(() => {
    onCompleteRef.current = onRevealComplete
  }, [onRevealComplete])

  const autoMode = motionState.autoReveal
  const isFullyVisible = autoMode || completed

  useEffect(() => {
    if (typeof window === 'undefined') return
    const rmQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const ptrQuery = window.matchMedia('(hover: none), (pointer: coarse)')

    const syncMode = () => {
      const reducedMotion = rmQuery.matches
      const autoReveal = reducedMotion || ptrQuery.matches
      setMotionState({ autoReveal, reducedMotion })
      if (autoReveal) {
        onCompleteRef.current?.()
      }
    }

    rmQuery.addEventListener('change', syncMode)
    ptrQuery.addEventListener('change', syncMode)
    return () => {
      rmQuery.removeEventListener('change', syncMode)
      ptrQuery.removeEventListener('change', syncMode)
    }
  }, [])

  useEffect(() => {
    if (!ready || autoMode || completed) return
    const zoneEl = zoneRef.current
    const headingEl = headingRef.current
    if (!zoneEl || !headingEl) return

    // Keep heading visually hidden via mask until cursor moves across it.
    const hiddenMask = 'linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0))'
    headingEl.style.maskImage = hiddenMask
    headingEl.style.webkitMaskImage = hiddenMask

    let zoneWidth = 0
    let zoneHeight = 0
    let h1OffsetX = 0
    let h1OffsetY = 0
    let h1Width = 0
    let h1Height = 0
    let samplePoints: SamplePoint[] = []

    const stamps: MaskStamp[] = []
    let hasLastStamp = false
    let lastStampX = 0
    let lastStampY = 0

    let hasPointer = false
    let pointerInside = false
    let targetX = 0
    let targetY = 0
    let smoothX = 0
    let smoothY = 0
    let ringX = 0
    let ringY = 0
    let cursorAlpha = 0

    let completing = false
    let completionAlpha = 0
    let notifiedComplete = false
    let rafId = 0

    const measureGeometry = () => {
      const zoneRect = zoneEl.getBoundingClientRect()
      const h1Rect = headingEl.getBoundingClientRect()
      zoneWidth = zoneRect.width
      zoneHeight = zoneRect.height
      h1OffsetX = h1Rect.left - zoneRect.left
      h1OffsetY = h1Rect.top - zoneRect.top
      h1Width = h1Rect.width
      h1Height = h1Rect.height

      const prevCovered = samplePoints
      const nextPoints: SamplePoint[] = []

      for (const span of phraseRefs.current) {
        if (!span) continue
        const clientRects = span.getClientRects()
        for (let rIdx = 0; rIdx < clientRects.length; rIdx += 1) {
          const r = clientRects[rIdx]
          if (r.width < 4 || r.height < 4) continue
          const cols = Math.max(2, Math.ceil(r.width / 54))
          const y = (r.top + r.bottom) / 2 - h1Rect.top
          for (let c = 0; c < cols; c += 1) {
            const frac = cols === 1 ? 0.5 : (c + 0.35) / (cols - 0.3)
            const x = r.left - h1Rect.left + r.width * Math.min(0.92, Math.max(0.08, frac))
            let alreadyCovered = false
            for (const s of stamps) {
              if (Math.hypot(x - s.x, y - s.y) <= COVER_RADIUS) {
                alreadyCovered = true
                break
              }
            }
            if (!alreadyCovered && prevCovered.length > 0) {
              for (const old of prevCovered) {
                if (old.covered && Math.hypot(x - old.x, y - old.y) <= 28) {
                  alreadyCovered = true
                  break
                }
              }
            }
            nextPoints.push({ x, y, covered: alreadyCovered })
          }
        }
      }

      samplePoints = nextPoints
    }

    const markCoverageAt = (hx: number, hy: number) => {
      for (let i = 0; i < samplePoints.length; i += 1) {
        const pt = samplePoints[i]
        if (!pt.covered && Math.hypot(pt.x - hx, pt.y - hy) <= COVER_RADIUS) {
          pt.covered = true
        }
      }
    }

    const pushStampIfNeeded = (hx: number, hy: number) => {
      if (stamps.length >= MAX_STAMPS) return
      for (let i = 0; i < stamps.length; i += 1) {
        if (Math.hypot(stamps[i].x - hx, stamps[i].y - hy) < STAMP_SPACING * 0.88) {
          return
        }
      }
      stamps.push({ x: hx, y: hy, progress: 0.25 })
    }

    const stampAlongPath = (hx: number, hy: number) => {
      const margin = 56
      if (
        hx < -margin ||
        hx > h1Width + margin ||
        hy < -margin ||
        hy > h1Height + margin
      ) {
        return
      }

      markCoverageAt(hx, hy)

      if (!hasLastStamp) {
        lastStampX = hx
        lastStampY = hy
        hasLastStamp = true
        pushStampIfNeeded(hx, hy)
        return
      }

      const dist = Math.hypot(hx - lastStampX, hy - lastStampY)
      if (dist >= STAMP_SPACING) {
        const steps = Math.min(8, Math.floor(dist / STAMP_SPACING))
        for (let s = 1; s <= steps; s += 1) {
          const t = s / steps
          const ix = lastStampX + (hx - lastStampX) * t
          const iy = lastStampY + (hy - lastStampY) * t
          markCoverageAt(ix, iy)
          pushStampIfNeeded(ix, iy)
        }
        lastStampX = hx
        lastStampY = hy
      }
    }

    const updateCursorVisuals = () => {
      const glowEl = glowRef.current
      const ringEl = ringRef.current
      const dotEl = dotRef.current

      const a = (completing ? cursorAlpha * (1 - completionAlpha) : cursorAlpha).toFixed(3)

      if (glowEl && hasPointer) {
        glowEl.style.opacity = a
        glowEl.style.transform = `translate3d(${(smoothX - 110).toFixed(1)}px, ${(smoothY - 110).toFixed(1)}px, 0)`
      }
      if (ringEl && hasPointer) {
        ringEl.style.opacity = a
        ringEl.style.transform = `translate3d(${(ringX - 28).toFixed(1)}px, ${(ringY - 28).toFixed(1)}px, 0)`
      }
      if (dotEl && hasPointer) {
        dotEl.style.opacity = a
        dotEl.style.transform = `translate3d(${(targetX - 5).toFixed(1)}px, ${(targetY - 5).toFixed(1)}px, 0)`
      }
    }

    const applyMaskToHeading = () => {
      const layers: string[] = []

      if (completing && completionAlpha > 0) {
        const ca = Math.min(1, completionAlpha).toFixed(3)
        layers.push(`linear-gradient(rgba(0,0,0,${ca}), rgba(0,0,0,${ca}))`)
      }

      if (pointerInside && hasPointer && cursorAlpha > 0.01) {
        const hx = smoothX - h1OffsetX
        const hy = smoothY - h1OffsetY
        layers.push(buildMaskLayer(hx, hy, SPOTLIGHT_RADIUS + 4, cursorAlpha))
      }

      for (let i = 0; i < stamps.length; i += 1) {
        const st = stamps[i]
        const radius =
          st.progress >= 1
            ? SPOTLIGHT_RADIUS
            : SPOTLIGHT_RADIUS * (0.48 + 0.52 * st.progress)
        layers.push(buildMaskLayer(st.x, st.y, radius, st.progress))
      }

      const value = layers.length > 0 ? layers.join(', ') : hiddenMask
      headingEl.style.maskImage = value
      headingEl.style.webkitMaskImage = value
    }

    const tick = () => {
      rafId = 0
      let needsNext = false

      if (hasPointer) {
        const dx = targetX - smoothX
        const dy = targetY - smoothY
        smoothX += dx * 0.22
        smoothY += dy * 0.22
        ringX += (targetX - ringX) * 0.16
        ringY += (targetY - ringY) * 0.16

        if (
          Math.abs(dx) > 0.35 ||
          Math.abs(dy) > 0.35 ||
          Math.abs(targetX - ringX) > 0.35 ||
          Math.abs(targetY - ringY) > 0.35
        ) {
          needsNext = true
        }
      }

      const targetCursorAlpha = pointerInside && !completing ? 1 : 0
      const alphaDiff = targetCursorAlpha - cursorAlpha
      if (Math.abs(alphaDiff) > 0.008) {
        cursorAlpha += alphaDiff * 0.14
        needsNext = true
      } else {
        cursorAlpha = targetCursorAlpha
      }

      if (pointerInside && hasPointer && !completing) {
        const hx = smoothX - h1OffsetX
        const hy = smoothY - h1OffsetY
        stampAlongPath(hx, hy)
      }

      for (let i = 0; i < stamps.length; i += 1) {
        if (stamps[i].progress < 1) {
          stamps[i].progress = Math.min(1, stamps[i].progress + 0.11)
          needsNext = true
        }
      }

      if (!completing && samplePoints.length > 0) {
        let coveredCount = 0
        for (let i = 0; i < samplePoints.length; i += 1) {
          if (samplePoints[i].covered) coveredCount += 1
        }
        if (coveredCount >= samplePoints.length) {
          completing = true
          if (!notifiedComplete) {
            notifiedComplete = true
            onCompleteRef.current?.()
          }
          needsNext = true
        }
      }

      if (completing) {
        completionAlpha = Math.min(1, completionAlpha + 0.065)
        needsNext = true
        if (completionAlpha >= 1) {
          headingEl.style.maskImage = ''
          headingEl.style.webkitMaskImage = ''
          cursorAlpha = 0
          updateCursorVisuals()
          setCompleted(true)
          return
        }
      }

      updateCursorVisuals()
      applyMaskToHeading()

      if (needsNext || pointerInside) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    const ensureLoop = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    measureGeometry()
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        measureGeometry()
      })
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        headingEl.style.maskImage = ''
        headingEl.style.webkitMaskImage = ''
        setCompleted(true)
        onCompleteRef.current?.()
        return
      }

      const rect = zoneEl.getBoundingClientRect()
      if (
        Math.abs(rect.width - zoneWidth) > 1 ||
        Math.abs(rect.height - zoneHeight) > 1 ||
        samplePoints.length === 0
      ) {
        measureGeometry()
      }

      targetX = event.clientX - rect.left
      targetY = event.clientY - rect.top
      if (!hasPointer) {
        smoothX = targetX
        smoothY = targetY
        ringX = targetX
        ringY = targetY
        hasPointer = true
      }
      pointerInside = true
      ensureLoop()
    }

    const onPointerLeave = () => {
      pointerInside = false
      ensureLoop()
    }

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        headingEl.style.maskImage = ''
        headingEl.style.webkitMaskImage = ''
        setCompleted(true)
        onCompleteRef.current?.()
      }
    }

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => measureGeometry())
        : null
    resizeObserver?.observe(zoneEl)

    zoneEl.addEventListener('pointermove', onPointerMove, { passive: true })
    zoneEl.addEventListener('pointerleave', onPointerLeave, { passive: true })
    zoneEl.addEventListener('pointerdown', onPointerDown, { passive: true })

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      resizeObserver?.disconnect()
      zoneEl.removeEventListener('pointermove', onPointerMove)
      zoneEl.removeEventListener('pointerleave', onPointerLeave)
      zoneEl.removeEventListener('pointerdown', onPointerDown)
      headingEl.style.maskImage = ''
      headingEl.style.webkitMaskImage = ''
    }
  }, [autoMode, completed, ready])

  const h1Class =
    'font-heading text-4xl font-bold tracking-tight text-balance text-[#102A43] sm:text-5xl md:text-6xl lg:text-[4.1rem] lg:leading-[1.04]'

  const autoAnimationClass =
    autoMode && ready && !motionState.reducedMotion ? 'cf-hero-enter-title' : ''
  const preReadyHiddenClass = autoMode && !ready ? 'opacity-0' : ''
  const isCentered = align === 'center'

  return (
    <div
      ref={zoneRef}
      className={`${!isFullyVisible && ready ? 'cursor-none select-none' : ''} ${isCentered ? 'mx-auto text-center' : ''} relative mt-4 -mx-4 rounded-3xl px-4 py-3 sm:-mx-5 sm:px-5`}
    >
      {/* Subtle pearl-white ambient highlight behind the interactive reveal stage */}
      <div
        className={`pointer-events-none absolute inset-0 -z-10 rounded-3xl bg-[radial-gradient(ellipse_at_50%_45%,rgba(37,99,235,0.06),rgba(15,157,154,0.04)_52%,transparent_80%)] transition-opacity duration-500 ${
          !isFullyVisible && ready ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden="true"
      />

      {/* Instruction cue & animated cursor indicator (desktop pointer exploration) */}
      {!autoMode ? (
        <div
          className={`pointer-events-none mb-3 flex h-5 items-center gap-2 transition-opacity duration-500 ${
            isCentered ? 'justify-center' : ''
          } ${ready && !completed ? 'opacity-100' : 'opacity-0'}`}
          aria-hidden="true"
        >
          <span className="cf-explore-cursor-dot relative flex size-4 items-center justify-center">
            <span className="cf-explore-cursor-ping absolute inset-0 rounded-full bg-[#0F9D9A]/35" />
            <span className="size-1.5 rounded-full bg-[#2563EB] shadow-[0_0_8px_rgba(15,157,154,0.65)]" />
          </span>
          <span className="text-[0.65rem] font-semibold tracking-[0.22em] text-[#64748B] uppercase">
            MOVE YOUR CURSOR TO EXPLORE
          </span>
        </div>
      ) : null}

      {/* Custom hero-scoped spotlight glow, trailing ring, and center dot */}
      {!isFullyVisible ? (
        <>
          <span
            ref={glowRef}
            aria-hidden="true"
            className="cf-hero-cursor-glow pointer-events-none absolute top-0 left-0 z-0 size-[220px] rounded-full opacity-0"
          />
          <span
            ref={ringRef}
            aria-hidden="true"
            className="cf-hero-cursor-ring pointer-events-none absolute top-0 left-0 z-20 size-14 rounded-full opacity-0"
          />
          <span
            ref={dotRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-20 size-2.5 rounded-full bg-white opacity-0 ring-2 ring-[#2563EB] shadow-[0_0_12px_rgba(15,157,154,0.75)]"
          />
        </>
      ) : null}

      <h1
        ref={headingRef}
        className={`${h1Class} ${autoAnimationClass} ${preReadyHiddenClass} relative z-10`}
      >
        <span
          ref={(el) => {
            phraseRefs.current[0] = el
          }}
          className="text-[#102A43]"
        >
          Campus issues,
        </span>{' '}
        <span
          ref={(el) => {
            phraseRefs.current[1] = el
          }}
          className="bg-gradient-to-r from-[#2563EB] to-[#0F9D9A] bg-clip-text text-transparent"
        >
          reported and
        </span>{' '}
        <span
          ref={(el) => {
            phraseRefs.current[2] = el
          }}
          className="bg-gradient-to-r from-[#0F9D9A] to-[#1D4ED8] bg-clip-text text-transparent"
        >
          resolved
        </span>{' '}
        <span
          ref={(el) => {
            phraseRefs.current[3] = el
          }}
          className="text-[#102A43]"
        >
          in one place.
        </span>
      </h1>
    </div>
  )
}
