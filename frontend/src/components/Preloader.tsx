import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import GoldenGearWrench from '@/components/GoldenGearWrench'

type PreloaderProps = {
  /** Whether the application is still initializing (or blocked on an error). */
  active: boolean
  /** Measurable startup initialization progress (0–100). */
  progress?: number
  /** Error message shown when startup initialization fails. */
  error?: string | null
  /** Retries startup initialization after an error. */
  onRetry?: () => void
  /** Lets the user dismiss a non-fatal startup error to inspect public pages. */
  onContinueAnyway?: () => void
}

type Particle = {
  top: string
  left: string
  size: number
  color: string
  duration: string
  delay: string
  dx: string
  dy: string
}

const PARTICLES: Particle[] = [
  { top: '14%', left: '12%', size: 3.5, color: '#16D9FF', duration: '5.4s', delay: '0s', dx: '6px', dy: '-12px' },
  { top: '22%', left: '84%', size: 3, color: '#B66BFF', duration: '6.2s', delay: '0.6s', dx: '-8px', dy: '-10px' },
  { top: '34%', left: '8%', size: 3, color: '#075BFF', duration: '5.8s', delay: '1.1s', dx: '8px', dy: '-8px' },
  { top: '18%', left: '66%', size: 2.5, color: '#16D9FF', duration: '4.9s', delay: '0.4s', dx: '-5px', dy: '-11px' },
  { top: '26%', left: '28%', size: 2.5, color: '#8A35FF', duration: '6.4s', delay: '0.9s', dx: '5px', dy: '-9px' },
  { top: '72%', left: '14%', size: 3.5, color: '#8A35FF', duration: '5.5s', delay: '0.3s', dx: '7px', dy: '-10px' },
  { top: '80%', left: '26%', size: 2.5, color: '#16D9FF', duration: '6.1s', delay: '1.4s', dx: '-6px', dy: '-8px' },
  { top: '76%', left: '86%', size: 3.5, color: '#16D9FF', duration: '5.2s', delay: '0.8s', dx: '-7px', dy: '-12px' },
  { top: '62%', left: '90%', size: 3, color: '#B66BFF', duration: '6.6s', delay: '0.2s', dx: '-8px', dy: '-9px' },
  { top: '48%', left: '92%', size: 2.5, color: '#075BFF', duration: '5.7s', delay: '1.6s', dx: '-6px', dy: '-7px' },
  { top: '54%', left: '6%', size: 3, color: '#16D9FF', duration: '6.0s', delay: '0.5s', dx: '6px', dy: '-11px' },
  { top: '86%', left: '68%', size: 3, color: '#8A35FF', duration: '5.3s', delay: '1.2s', dx: '-5px', dy: '-10px' },
]

/**
 * Full-screen brand preloader matching the official CampusFix logo identity
 * (deep navy, electric blue, cyan, and purple) with the animated golden
 * maintenance gear accent and synchronized measurable loading percentage.
 */
export default function Preloader({
  active,
  progress = 0,
  error,
  onRetry,
  onContinueAnyway,
}: PreloaderProps) {
  const [rendered, setRendered] = useState(active)
  const [visible, setVisible] = useState(active)
  const [displayProgress, setDisplayProgress] = useState(0)

  const clampedTarget = Math.max(0, Math.min(100, Math.round(progress)))
  const targetProgressRef = useRef(clampedTarget)
  const activeRef = useRef(active)
  const currentProgressRef = useRef(0)
  const startTimeRef = useRef(0)

  if (active && !rendered) {
    setRendered(true)
  }

  useEffect(() => {
    targetProgressRef.current = clampedTarget
    activeRef.current = active
  }, [clampedTarget, active])

  // Continuously and monotonically advance 0 -> 100% synchronized with real
  // initialization milestones, never moving backwards mid-load.
  useEffect(() => {
    if (!rendered) return

    if (error) {
      currentProgressRef.current = 0
      startTimeRef.current = 0
      return
    }

    if (startTimeRef.current === 0) {
      startTimeRef.current = performance.now()
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) {
      const frame = window.requestAnimationFrame(() => {
        const next = Math.max(
          currentProgressRef.current,
          activeRef.current ? targetProgressRef.current : 100,
        )
        currentProgressRef.current = next
        setDisplayProgress(next)
      })
      return () => window.cancelAnimationFrame(frame)
    }

    let rafId = 0
    let lastTime = performance.now()

    const step = (now: number) => {
      const dt = Math.min(250, Math.max(0, now - lastTime))
      lastTime = now

      const elapsed = Math.max(0, now - startTimeRef.current)
      const isStillActive = activeRef.current
      const milestone = targetProgressRef.current

      // Smooth time-paced curve over 2.7s, capped at real milestone ceiling
      // while initialization is still pending, then finishing cleanly to 100%.
      const timeCurve = Math.min(100, (elapsed / 2700) * 100)
      const ceiling = !isStillActive
        ? 100
        : milestone >= 90
          ? Math.min(99, timeCurve)
          : Math.min(Math.max(20, milestone), timeCurve)

      let current = currentProgressRef.current
      if (current < ceiling) {
        const rate = isStillActive ? 140 : 320
        const stepSize = Math.min(ceiling - current, Math.max(0.5, (dt / 1000) * rate))
        current = Math.min(ceiling, current + stepSize)
      }

      // Strictly monotonic during a load: never step backwards.
      const nextRounded = Math.max(
        Math.round(currentProgressRef.current),
        Math.min(100, Math.round(current)),
      )
      currentProgressRef.current = Math.max(currentProgressRef.current, current)
      setDisplayProgress((prev) => (prev >= nextRounded ? prev : nextRounded))

      if (isStillActive || currentProgressRef.current < 100) {
        rafId = window.requestAnimationFrame(step)
      }
    }

    rafId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(rafId)
  }, [rendered, active, error])

  useEffect(() => {
    if (active) {
      const frame = window.requestAnimationFrame(() => setVisible(true))
      return () => window.cancelAnimationFrame(frame)
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // Hold briefly at 100% so completion is clearly visible before fading out.
    const fadeDelay = prefersReducedMotion ? 0 : 180
    const fadeDuration = prefersReducedMotion ? 0 : 380

    const hideTimer = window.setTimeout(() => setVisible(false), fadeDelay)
    const unmountTimer = window.setTimeout(
      () => setRendered(false),
      fadeDelay + fadeDuration,
    )

    return () => {
      window.clearTimeout(hideTimer)
      window.clearTimeout(unmountTimer)
    }
  }, [active])

  // Prevent background page scroll while the preloader covers the viewport.
  useEffect(() => {
    if (!rendered) return
    const previousBodyOverflow = document.body.style.overflow
    const previousHtmlOverflow = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousHtmlOverflow
    }
  }, [rendered])

  if (!rendered) return null

  const clampedProgress = Math.max(0, Math.min(100, displayProgress))

  return (
    <div
      className={`cf-preloader-backdrop fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden px-4 py-6 text-white transition-opacity duration-380 ease-out motion-reduce:transition-none ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
      role={error ? 'alertdialog' : 'status'}
      aria-modal={error ? 'true' : undefined}
      aria-busy={active && !error}
      aria-live="polite"
      aria-label="CampusFix application startup"
    >
      {/* Subtle futuristic grid */}
      <div
        className="cf-preloader-grid pointer-events-none absolute inset-0"
        aria-hidden="true"
      />

      {/* Ambient corner gradient waves & digital network accents */}
      <div
        className="cf-preloader-ambient pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 600 400"
          className="absolute -top-12 -left-16 h-[220px] w-[340px] opacity-50 sm:h-[300px] sm:w-[460px] lg:h-[380px] lg:w-[580px]"
          fill="none"
        >
          <defs>
            <linearGradient id="cf-wave-tl" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#16D9FF" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#075BFF" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#07164A" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0 0 H520 C420 90 310 110 210 190 C120 262 72 325 0 380 Z"
            fill="url(#cf-wave-tl)"
          />
          <path
            d="M0 245 C115 215 190 155 280 95 C350 48 420 22 505 0"
            stroke="#16D9FF"
            strokeOpacity="0.25"
            strokeWidth="1.5"
          />
        </svg>

        <svg
          viewBox="0 0 600 400"
          className="absolute -right-16 -bottom-12 h-[220px] w-[340px] opacity-55 sm:h-[300px] sm:w-[460px] lg:h-[380px] lg:w-[580px]"
          fill="none"
        >
          <defs>
            <linearGradient id="cf-wave-br" x1="1" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#8A35FF" stopOpacity="0.48" />
              <stop offset="55%" stopColor="#075BFF" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#050B2E" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M600 400 H80 C180 310 290 290 390 210 C480 138 528 75 600 20 Z"
            fill="url(#cf-wave-br)"
          />
          <path
            d="M600 155 C485 185 410 245 320 305 C250 352 180 378 95 400"
            stroke="#B66BFF"
            strokeOpacity="0.26"
            strokeWidth="1.5"
          />
        </svg>

        <div className="absolute -top-28 -left-24 size-80 rounded-full bg-[#075BFF]/18 blur-3xl sm:size-[26rem]" />
        <div className="absolute -right-24 -bottom-28 size-80 rounded-full bg-[#8A35FF]/20 blur-3xl sm:size-[28rem]" />

        {PARTICLES.map((particle, idx) => (
          <span
            key={idx}
            className="cf-preloader-particle absolute rounded-full"
            style={
              {
                top: particle.top,
                left: particle.left,
                width: `${particle.size}px`,
                height: `${particle.size}px`,
                backgroundColor: particle.color,
                boxShadow: `0 0 ${particle.size * 3}px ${particle.color}`,
                '--cf-dur': particle.duration,
                '--cf-delay': particle.delay,
                '--cf-px': particle.dx,
                '--cf-py': particle.dy,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Central balanced composition */}
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center justify-center text-center">
        <div className="relative flex items-center justify-center">
          {/* Soft blue-purple radial glow behind the central logo */}
          <div
            className="cf-preloader-aura pointer-events-none absolute -inset-8 rounded-full sm:-inset-12"
            style={{
              background:
                'radial-gradient(circle, rgba(22,217,255,0.2) 0%, rgba(7,91,255,0.18) 38%, rgba(138,53,255,0.14) 64%, transparent 76%)',
              filter: 'blur(26px)',
            }}
            aria-hidden="true"
          />

          {/* Thin slow-moving orbital rings behind the logo */}
          <div
            className="cf-preloader-orbit-cw pointer-events-none absolute size-[240px] rounded-full border border-[#16D9FF]/20 sm:size-[330px] md:size-[380px]"
            aria-hidden="true"
          >
            <span className="absolute -top-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-[#16D9FF] shadow-[0_0_10px_#16D9FF]" />
          </div>

          <div
            className="cf-preloader-orbit-ccw pointer-events-none absolute size-[194px] rounded-full border border-dashed border-[#8A35FF]/28 sm:size-[265px] md:size-[305px]"
            aria-hidden="true"
          >
            <span className="absolute top-1/2 -left-1 size-1.5 -translate-y-1/2 rounded-full bg-[#B66BFF] shadow-[0_0_10px_#B66BFF]" />
          </div>

          {/* Official CampusFix logo (uncropped, proportions preserved) */}
          <div className="cf-preloader-logo-stage relative z-10 w-[min(74vw,270px)] sm:w-[350px] md:w-[400px]">
            <img
              src="/campusfix-logo.png"
              alt="CampusFix — Smart Campus Maintenance System"
              width={1536}
              height={1024}
              decoding="sync"
              fetchPriority="high"
              style={{
                maskImage:
                  'radial-gradient(ellipse 50% 50% at 50% 50%, #000 72%, rgba(0, 0, 0, 0.55) 86%, transparent 99%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 50% 50% at 50% 50%, #000 72%, rgba(0, 0, 0, 0.55) 86%, transparent 99%)',
              }}
              className="aspect-[3/2] h-auto w-full select-none object-contain drop-shadow-[0_12px_32px_rgba(7,91,255,0.28)]"
              draggable={false}
            />
          </div>
        </div>

        {/* Below the logo: error recovery OR golden gear + typography + numerical percentage + progress bar */}
        {error ? (
          <div
            role="alert"
            className="cf-preloader-error mt-4 w-full max-w-md rounded-2xl border border-[#8A35FF]/45 bg-[#07164A]/92 px-5 py-4 text-center shadow-[0_16px_44px_rgba(5,11,46,0.75)] backdrop-blur-md"
          >
            <div className="mx-auto mb-2 flex size-9 items-center justify-center rounded-full border border-[#B66BFF]/35 bg-[#8A35FF]/20 text-[#B66BFF]">
              <AlertTriangle className="size-4" />
            </div>
            <p className="text-sm font-semibold text-white">
              Unable to initialize CampusFix
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {error}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              {onRetry ? (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#16D9FF] via-[#075BFF] to-[#8A35FF] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(7,91,255,0.5)] transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16D9FF]"
                >
                  <RefreshCw className="size-3.5" />
                  Retry initialization
                </button>
              ) : null}
              {onContinueAnyway ? (
                <button
                  type="button"
                  onClick={onContinueAnyway}
                  className="inline-flex cursor-pointer items-center rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-[#16D9FF]/45 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16D9FF]"
                >
                  Continue to site
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="mt-2 flex w-full max-w-sm flex-col items-center gap-2 sm:mt-3 sm:gap-2.5">
            {/* Golden maintenance gear & wrench positioned neatly below the logo */}
            <div className="cf-preloader-gear-stage flex items-center justify-center">
              <GoldenGearWrench className="size-12 sm:size-14 md:size-16" />
            </div>

            <div className="cf-preloader-copy space-y-1 text-center">
              <p className="text-[0.68rem] font-semibold tracking-[0.2em] text-[#16D9FF]/95 uppercase sm:text-xs">
                Smart Campus Maintenance System
              </p>
              <p className="text-xs font-medium text-white/95 sm:text-sm">
                Preparing your{' '}
                <span className="text-[#16D9FF]">campus experience</span>...
              </p>
            </div>

            {/* Prominent numerical loading percentage directly above the progress bar */}
            <div className="cf-preloader-progress-wrap mt-1 flex w-64 flex-col items-center gap-2 sm:w-80">
              <div
                className="text-2xl font-bold tracking-tight text-white tabular-nums sm:text-3xl"
                style={{
                  textShadow:
                    '0 0 14px rgba(22, 217, 255, 0.65), 0 0 28px rgba(138, 53, 255, 0.35)',
                }}
              >
                {clampedProgress}%
              </div>

              {/* Synchronized cyan-to-electric-blue-to-purple glowing progress bar */}
              <div
                className="relative h-2 w-full overflow-hidden rounded-full border border-[#16D9FF]/25 bg-[#07164A]/85 shadow-[inset_0_1px_2px_rgba(5,11,46,0.9),0_0_16px_rgba(7,91,255,0.22)]"
                role="progressbar"
                aria-label="CampusFix initialization progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={clampedProgress}
              >
                <div
                  className="relative h-full rounded-full"
                  style={{
                    width: `${clampedProgress}%`,
                    background:
                      'linear-gradient(90deg, #16D9FF 0%, #075BFF 52%, #8A35FF 88%, #B66BFF 100%)',
                    boxShadow:
                      '0 0 14px rgba(22, 217, 255, 0.72), 0 0 24px rgba(138, 53, 255, 0.45)',
                  }}
                >
                  <span
                    className="absolute inset-y-0 right-0 w-6 rounded-full bg-white/40 blur-[3px]"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <p className="pt-0.5 text-[0.7rem] tracking-wide text-slate-300/90 sm:text-xs">
                Making every{' '}
                <span className="font-medium text-[#16D9FF]">classroom</span>{' '}
                better.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
