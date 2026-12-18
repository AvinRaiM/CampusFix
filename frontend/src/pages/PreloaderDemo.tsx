import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowRight, RotateCcw, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import GoldenGearWrench from '@/components/GoldenGearWrench'

const DEMO_DURATION_MS = 10_000
const PROGRESS_COMPLETE_MS = 9_200
const FADE_START_MS = 9_300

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

const DEMO_PARTICLES: Particle[] = [
  { top: '12%', left: '10%', size: 4, color: '#16D9FF', duration: '5.4s', delay: '0.2s', dx: '6px', dy: '-12px' },
  { top: '20%', left: '86%', size: 3.5, color: '#B66BFF', duration: '6.0s', delay: '0.6s', dx: '-8px', dy: '-10px' },
  { top: '34%', left: '7%', size: 3, color: '#075BFF', duration: '5.8s', delay: '1.0s', dx: '8px', dy: '-8px' },
  { top: '16%', left: '68%', size: 2.5, color: '#16D9FF', duration: '4.9s', delay: '0.5s', dx: '-5px', dy: '-11px' },
  { top: '27%', left: '24%', size: 2.5, color: '#8A35FF', duration: '6.2s', delay: '0.8s', dx: '5px', dy: '-9px' },
  { top: '72%', left: '13%', size: 3.5, color: '#8A35FF', duration: '5.5s', delay: '0.4s', dx: '7px', dy: '-10px' },
  { top: '82%', left: '28%', size: 2.5, color: '#16D9FF', duration: '6.1s', delay: '1.2s', dx: '-6px', dy: '-8px' },
  { top: '75%', left: '88%', size: 4, color: '#16D9FF', duration: '5.2s', delay: '0.7s', dx: '-7px', dy: '-12px' },
  { top: '60%', left: '91%', size: 3, color: '#B66BFF', duration: '6.4s', delay: '0.3s', dx: '-8px', dy: '-9px' },
  { top: '46%', left: '92%', size: 2.5, color: '#075BFF', duration: '5.7s', delay: '1.4s', dx: '-6px', dy: '-7px' },
  { top: '53%', left: '6%', size: 3, color: '#16D9FF', duration: '5.9s', delay: '0.5s', dx: '6px', dy: '-11px' },
  { top: '86%', left: '70%', size: 3, color: '#8A35FF', duration: '5.3s', delay: '1.1s', dx: '-5px', dy: '-10px' },
]

/**
 * Isolated 10-second CampusFix visual preloader demonstration.
 * Does not touch production auth, APIs, Firebase, or dashboards.
 */
export default function PreloaderDemo() {
  const [runId, setRunId] = useState(0)
  const [progress, setProgress] = useState(0)
  const [fadingOut, setFadingOut] = useState(false)
  const [completed, setCompleted] = useState(false)

  useEffect(() => {
    const start = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const elapsed = now - start
      const nextProgress = Math.min(
        100,
        Math.round((elapsed / PROGRESS_COMPLETE_MS) * 100),
      )

      setProgress((prev) => (nextProgress > prev ? nextProgress : prev))

      if (elapsed >= FADE_START_MS) {
        setFadingOut(true)
      }

      if (elapsed >= DEMO_DURATION_MS) {
        setProgress(100)
        setCompleted(true)
        return
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(rafId)
    }
  }, [runId])

  const handleReplay = () => {
    setCompleted(false)
    setFadingOut(false)
    setProgress(0)
    setRunId((id) => id + 1)
  }

  if (completed) {
    return (
      <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[#050B2E] px-4 py-10 text-white">
        {/* Deep navy + blue/purple ambient background matching the official logo */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 18% 18%, rgba(7,91,255,0.24) 0%, transparent 45%), radial-gradient(circle at 84% 82%, rgba(138,53,255,0.26) 0%, transparent 48%), linear-gradient(155deg, #050B2E 0%, #07164A 52%, #050B2E 100%)',
          }}
          aria-hidden="true"
        />
        <div
          className="cf-preloader-grid pointer-events-none absolute inset-0"
          aria-hidden="true"
        />

        <div className="cf-preloader-logo-stage relative z-10 flex w-full max-w-xl flex-col items-center rounded-3xl border border-[#16D9FF]/25 bg-[#07164A]/70 px-6 py-9 text-center shadow-[0_24px_80px_rgba(5,11,46,0.8)] backdrop-blur-xl sm:px-10 sm:py-11">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#16D9FF]/30 bg-[#050B2E]/70 px-3.5 py-1 text-xs font-medium text-[#16D9FF]">
            <Sparkles className="size-3.5" />
            Preloader preview complete
          </div>

          <div className="w-[min(78vw,280px)] sm:w-[320px]">
            <img
              src="/campusfix-logo.png"
              alt="CampusFix — Smart Campus Maintenance System"
              width={1536}
              height={1024}
              style={{
                maskImage:
                  'radial-gradient(ellipse 50% 50% at 50% 50%, #000 72%, rgba(0, 0, 0, 0.55) 86%, transparent 99%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 50% 50% at 50% 50%, #000 72%, rgba(0, 0, 0, 0.55) 86%, transparent 99%)',
              }}
              className="aspect-[3/2] h-auto w-full select-none object-contain"
              draggable={false}
            />
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Welcome to{' '}
            <span className="bg-gradient-to-r from-[#16D9FF] via-[#075BFF] to-[#B66BFF] bg-clip-text text-transparent">
              CampusFix
            </span>
          </h1>
          <p className="mt-2 max-w-md text-sm text-slate-300">
            Smart Campus Maintenance System — Making every classroom better.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#16D9FF] via-[#075BFF] to-[#8A35FF] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(7,91,255,0.5)] transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16D9FF]"
            >
              <RotateCcw className="size-4" />
              Replay Demo
            </button>

            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-[#16D9FF]/45 hover:bg-white/10 hover:text-white"
            >
              Open CampusFix App
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <div
      key={runId}
      className={`cf-demo-stage-bg fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden px-4 py-6 text-white transition-opacity duration-700 ease-out motion-reduce:transition-none ${
        fadingOut ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 18% 18%, rgba(7, 91, 255, 0.24) 0%, transparent 45%), radial-gradient(circle at 84% 82%, rgba(138, 53, 255, 0.26) 0%, transparent 48%), radial-gradient(circle at 50% 48%, rgba(22, 217, 255, 0.1) 0%, transparent 56%), linear-gradient(155deg, #050B2E 0%, #07164A 52%, #050B2E 100%)',
      }}
      role="status"
      aria-live="polite"
      aria-label="CampusFix 10-second preloader demonstration"
    >
      {/* Subtle futuristic grid */}
      <div
        className="cf-preloader-grid pointer-events-none absolute inset-0"
        aria-hidden="true"
      />

      {/* 0-2s: Edge gradient waves & floating glowing particles */}
      <div
        className="cf-demo-stage-particles pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 600 400"
          className="absolute -top-12 -left-16 h-[220px] w-[340px] opacity-55 sm:h-[300px] sm:w-[460px] lg:h-[380px] lg:w-[580px]"
          fill="none"
        >
          <defs>
            <linearGradient id="cf-demo-wave-tl" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#16D9FF" stopOpacity="0.48" />
              <stop offset="55%" stopColor="#075BFF" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#07164A" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0 0 H520 C420 90 310 110 210 190 C120 262 72 325 0 380 Z"
            fill="url(#cf-demo-wave-tl)"
          />
          <path
            d="M0 245 C115 215 190 155 280 95 C350 48 420 22 505 0"
            stroke="#16D9FF"
            strokeOpacity="0.28"
            strokeWidth="1.5"
          />
        </svg>

        <svg
          viewBox="0 0 600 400"
          className="absolute -right-16 -bottom-12 h-[220px] w-[340px] opacity-60 sm:h-[300px] sm:w-[460px] lg:h-[380px] lg:w-[580px]"
          fill="none"
        >
          <defs>
            <linearGradient id="cf-demo-wave-br" x1="1" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#8A35FF" stopOpacity="0.52" />
              <stop offset="55%" stopColor="#075BFF" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#050B2E" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M600 400 H80 C180 310 290 290 390 210 C480 138 528 75 600 20 Z"
            fill="url(#cf-demo-wave-br)"
          />
          <path
            d="M600 155 C485 185 410 245 320 305 C250 352 180 378 95 400"
            stroke="#B66BFF"
            strokeOpacity="0.3"
            strokeWidth="1.5"
          />
        </svg>

        <div className="absolute -top-28 -left-24 size-80 rounded-full bg-[#075BFF]/20 blur-3xl sm:size-[26rem]" />
        <div className="absolute -right-24 -bottom-28 size-80 rounded-full bg-[#8A35FF]/22 blur-3xl sm:size-[28rem]" />

        {DEMO_PARTICLES.map((particle, idx) => (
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

      {/* Central uncluttered stage */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center justify-center text-center">
        {/* 4-6s: Animated Golden Gear & Wrench positioned cleanly ABOVE the logo */}
        <div className="cf-demo-stage-gear relative z-20 mb-1 sm:mb-2">
          <GoldenGearWrench className="size-16 sm:size-20 md:size-[88px]" />
        </div>

        {/* Official CampusFix logo + orbital rings behind it */}
        <div className="relative flex items-center justify-center">
          <div
            className="cf-preloader-aura pointer-events-none absolute -inset-8 rounded-full sm:-inset-12"
            style={{
              background:
                'radial-gradient(circle, rgba(22,217,255,0.22) 0%, rgba(7,91,255,0.18) 38%, rgba(138,53,255,0.14) 64%, transparent 76%)',
              filter: 'blur(26px)',
            }}
            aria-hidden="true"
          />

          <div
            className="cf-demo-stage-orbits-cw pointer-events-none absolute size-[265px] rounded-full border border-[#16D9FF]/22 sm:size-[370px] md:size-[420px]"
            style={{
              boxShadow: 'inset 0 0 28px rgba(22, 217, 255, 0.08)',
            }}
            aria-hidden="true"
          >
            <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-[#16D9FF] shadow-[0_0_12px_#16D9FF]" />
            <span className="absolute right-8 bottom-7 size-1.5 rounded-full bg-[#B66BFF] shadow-[0_0_10px_#B66BFF]" />
          </div>

          <div
            className="cf-demo-stage-orbits-ccw pointer-events-none absolute size-[210px] rounded-full border border-dashed border-[#8A35FF]/32 sm:size-[295px] md:size-[340px]"
            aria-hidden="true"
          >
            <span className="absolute top-1/2 -left-1 size-1.5 -translate-y-1/2 rounded-full bg-[#075BFF] shadow-[0_0_10px_#075BFF]" />
          </div>

          {/* 2-4s: Official CampusFix logo smoothly scales into view */}
          <div className="cf-demo-stage-logo relative z-10 w-[min(82vw,310px)] sm:w-[390px] md:w-[440px]">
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
              className="aspect-[3/2] h-auto w-full select-none object-contain drop-shadow-[0_12px_36px_rgba(7,91,255,0.28)]"
              draggable={false}
            />
          </div>
        </div>

        {/* Text & synchronized 0%-100% progress bar */}
        <div className="cf-demo-stage-copy mt-2 flex w-full max-w-md flex-col items-center gap-2 sm:mt-3">
          <p className="text-[0.68rem] font-semibold tracking-[0.2em] text-[#16D9FF]/95 uppercase sm:text-xs">
            Smart Campus Maintenance System
          </p>

          <p className="text-xs font-medium text-white/95 sm:text-sm">
            Preparing your{' '}
            <span className="text-[#16D9FF]">campus experience</span>...
          </p>

          <div
            className="mt-1 text-2xl font-bold tracking-tight text-white tabular-nums sm:text-3xl"
            style={{
              textShadow:
                '0 0 14px rgba(22, 217, 255, 0.65), 0 0 28px rgba(138, 53, 255, 0.35)',
            }}
          >
            {progress}%
          </div>

          <div
            className="relative h-2 w-64 overflow-hidden rounded-full border border-[#16D9FF]/25 bg-[#07164A]/85 shadow-[inset_0_1px_2px_rgba(5,11,46,0.9),0_0_16px_rgba(7,91,255,0.22)] sm:w-80"
            role="progressbar"
            aria-label="CampusFix demo loading progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div
              className="relative h-full rounded-full transition-[width] duration-75 ease-linear motion-reduce:transition-none"
              style={{
                width: `${progress}%`,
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
    </div>
  )
}
