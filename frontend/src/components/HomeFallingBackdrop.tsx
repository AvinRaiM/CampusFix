import { useId } from 'react'
import type { CSSProperties, ReactNode } from 'react'

type HomeElementKind = 'gear' | 'particle' | 'bulb' | 'tool' | 'campus'

type FallingElement = {
  id: string
  kind: HomeElementKind
  left: string
  size: number
  fallDuration: string
  fallDelay: string
  swayDuration: string
  swayDelay: string
  swayX: string
  rotA: string
  rotB: string
  opacity: number
  fadeEarly?: boolean
  softBlur?: boolean
  particleColor?: 'cyan' | 'blue'
  responsiveClass?: string
}

const FALLING_ELEMENTS: FallingElement[] = [
  {
    id: 'gear-1',
    kind: 'gear',
    left: '4%',
    size: 30,
    fallDuration: '19s',
    fallDelay: '-3s',
    swayDuration: '4.6s',
    swayDelay: '-1s',
    swayX: '10px',
    rotA: '-14deg',
    rotB: '16deg',
    opacity: 0.48,
  },
  {
    id: 'particle-1',
    kind: 'particle',
    left: '11%',
    size: 10,
    fallDuration: '14.5s',
    fallDelay: '-7s',
    swayDuration: '3.6s',
    swayDelay: '-0.5s',
    swayX: '12px',
    rotA: '0deg',
    rotB: '0deg',
    opacity: 0.55,
    particleColor: 'cyan',
    fadeEarly: true,
  },
  {
    id: 'bulb-1',
    kind: 'bulb',
    left: '18%',
    size: 26,
    fallDuration: '21s',
    fallDelay: '-12s',
    swayDuration: '5.1s',
    swayDelay: '-2.2s',
    swayX: '9px',
    rotA: '-10deg',
    rotB: '12deg',
    opacity: 0.42,
    softBlur: true,
    responsiveClass: 'hidden md:block',
  },
  {
    id: 'tool-1',
    kind: 'tool',
    left: '28%',
    size: 28,
    fallDuration: '18s',
    fallDelay: '-5s',
    swayDuration: '4.4s',
    swayDelay: '-1.3s',
    swayX: '8px',
    rotA: '-18deg',
    rotB: '12deg',
    opacity: 0.36,
    fadeEarly: true,
    responsiveClass: 'hidden lg:block',
  },
  {
    id: 'particle-2',
    kind: 'particle',
    left: '39%',
    size: 8,
    fallDuration: '15.5s',
    fallDelay: '-10s',
    swayDuration: '3.9s',
    swayDelay: '-1.7s',
    swayX: '11px',
    rotA: '0deg',
    rotB: '0deg',
    opacity: 0.48,
    particleColor: 'blue',
    fadeEarly: true,
    responsiveClass: 'hidden sm:block',
  },
  {
    id: 'campus-1',
    kind: 'campus',
    left: '50%',
    size: 30,
    fallDuration: '23s',
    fallDelay: '-15s',
    swayDuration: '5.4s',
    swayDelay: '-0.7s',
    swayX: '7px',
    rotA: '-6deg',
    rotB: '6deg',
    opacity: 0.32,
    softBlur: true,
    fadeEarly: true,
    responsiveClass: 'hidden lg:block',
  },
  {
    id: 'particle-3',
    kind: 'particle',
    left: '62%',
    size: 9,
    fallDuration: '14s',
    fallDelay: '-2.5s',
    swayDuration: '3.4s',
    swayDelay: '-1.2s',
    swayX: '12px',
    rotA: '0deg',
    rotB: '0deg',
    opacity: 0.5,
    particleColor: 'cyan',
    fadeEarly: true,
    responsiveClass: 'hidden sm:block',
  },
  {
    id: 'gear-2',
    kind: 'gear',
    left: '73%',
    size: 26,
    fallDuration: '20s',
    fallDelay: '-9.5s',
    swayDuration: '4.8s',
    swayDelay: '-2.4s',
    swayX: '10px',
    rotA: '-12deg',
    rotB: '14deg',
    opacity: 0.42,
    softBlur: true,
    responsiveClass: 'hidden md:block',
  },
  {
    id: 'campus-2',
    kind: 'campus',
    left: '82%',
    size: 32,
    fallDuration: '22s',
    fallDelay: '-6s',
    swayDuration: '5.0s',
    swayDelay: '-1.8s',
    swayX: '8px',
    rotA: '-8deg',
    rotB: '7deg',
    opacity: 0.42,
    responsiveClass: 'hidden sm:block',
  },
  {
    id: 'bulb-2',
    kind: 'bulb',
    left: '89%',
    size: 28,
    fallDuration: '17s',
    fallDelay: '-13.5s',
    swayDuration: '4.2s',
    swayDelay: '-0.9s',
    swayX: '9px',
    rotA: '-11deg',
    rotB: '10deg',
    opacity: 0.48,
  },
  {
    id: 'tool-2',
    kind: 'tool',
    left: '94%',
    size: 26,
    fallDuration: '19.5s',
    fallDelay: '-4.2s',
    swayDuration: '4.5s',
    swayDelay: '-2.0s',
    swayX: '7px',
    rotA: '-16deg',
    rotB: '14deg',
    opacity: 0.44,
    fadeEarly: true,
  },
  {
    id: 'particle-4',
    kind: 'particle',
    left: '7%',
    size: 7,
    fallDuration: '16s',
    fallDelay: '-11.5s',
    swayDuration: '3.7s',
    swayDelay: '-1.4s',
    swayX: '9px',
    rotA: '0deg',
    rotB: '0deg',
    opacity: 0.52,
    particleColor: 'blue',
  },
  {
    id: 'gear-3',
    kind: 'gear',
    left: '91%',
    size: 22,
    fallDuration: '16.5s',
    fallDelay: '-8.2s',
    swayDuration: '4.1s',
    swayDelay: '-0.6s',
    swayX: '8px',
    rotA: '-14deg',
    rotB: '14deg',
    opacity: 0.45,
    fadeEarly: true,
  },
  {
    id: 'particle-5',
    kind: 'particle',
    left: '86%',
    size: 11,
    fallDuration: '15s',
    fallDelay: '-1.5s',
    swayDuration: '3.5s',
    swayDelay: '-1.1s',
    swayX: '10px',
    rotA: '0deg',
    rotB: '0deg',
    opacity: 0.52,
    particleColor: 'cyan',
  },
]

function GoldenGearSymbol() {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 36 36" className="h-full w-full" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-gold`} x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="48%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path
        d="M15.6 5.2c.6-2.4 4.2-2.4 4.8 0a2.5 2.5 0 0 0 3.7 1.5c2.2-1.3 4.7 1.2 3.4 3.4a2.5 2.5 0 0 0 1.5 3.7c2.4.6 2.4 4.2 0 4.8a2.5 2.5 0 0 0-1.5 3.7c1.3 2.2-1.2 4.7-3.4 3.4a2.5 2.5 0 0 0-3.7 1.5c-.6 2.4-4.2 2.4-4.8 0a2.5 2.5 0 0 0-3.7-1.5c-2.2 1.3-4.7-1.2-3.4-3.4a2.5 2.5 0 0 0-1.5-3.7c-2.4-.6-2.4-4.2 0-4.8a2.5 2.5 0 0 0 1.5-3.7c-1.3-2.2 1.2-4.7 3.4-3.4 1.4.8 3.2.1 3.7-1.5Z"
        fill={`url(#${uid}-gold)`}
        stroke="#D97706"
        strokeWidth="1.2"
      />
      <circle cx="18" cy="18" r="5" fill="#FFFFFF" stroke="#D97706" strokeWidth="1.3" />
    </svg>
  )
}

function MiniBulbSymbol() {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 36 36" className="h-full w-full" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-bulb`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="50%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </radialGradient>
      </defs>
      <circle cx="18" cy="14" r="12" fill="#FACC15" fillOpacity="0.22" />
      <path
        d="M10.5 14.5 C10.5 9.6 13.8 6 18 6 C22.2 6 25.5 9.6 25.5 14.5 C25.5 17.8 23.4 19.8 22.6 21.8 H13.4 C12.6 19.8 10.5 17.8 10.5 14.5 Z"
        fill={`url(#${uid}-bulb)`}
        stroke="#D97706"
        strokeWidth="1"
      />
      <path d="M13.3 13 C13.3 10.2 15.2 8.2 17.5 7.6" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="14.2" y="21.8" width="7.6" height="5.4" rx="1.6" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.9" />
      <path d="M16 27.2 H20 L19.2 29.4 H16.8 Z" fill="#475569" />
    </svg>
  )
}

function MiniToolSymbol() {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 36 36" className="h-full w-full" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-tool`} x1="6" y1="6" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="55%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>
      <path
        d="M25.5 6.8a6 6 0 0 0-7.7 7.7L8.4 23.9a2.4 2.4 0 0 0 3.4 3.4l9.4-9.4a6 6 0 0 0 7.7-7.7l-3.4 3.4-2.8-.7-.7-2.8 3.5-3.3Z"
        fill={`url(#${uid}-tool)`}
        stroke="#334155"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <circle cx="10.2" cy="25.6" r="1.2" fill="#38BDF8" />
    </svg>
  )
}

function MiniCampusSymbol() {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 36 36" className="h-full w-full" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-campus`} x1="6" y1="6" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <path d="M18 6 L30 13 H6 L18 6 Z" fill={`url(#${uid}-campus)`} stroke="#1E40AF" strokeWidth="0.9" strokeLinejoin="round" />
      <rect x="8" y="13" width="20" height="15" rx="1.5" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="1" />
      <rect x="11.5" y="16" width="3" height="8" rx="0.8" fill="#60A5FA" />
      <rect x="16.5" y="16" width="3" height="8" rx="0.8" fill="#2563EB" />
      <rect x="21.5" y="16" width="3" height="8" rx="0.8" fill="#7C3AED" />
      <rect x="6" y="28" width="24" height="2.4" rx="1" fill="#1E3A8A" />
    </svg>
  )
}

function GlowingParticle({ color }: { color: 'cyan' | 'blue' }) {
  const bg =
    color === 'cyan'
      ? 'bg-[#06B6D4] shadow-[0_0_12px_rgba(6,182,212,0.75)]'
      : 'bg-[#2563EB] shadow-[0_0_12px_rgba(37,99,235,0.7)]'
  return <span className={`block h-full w-full rounded-full ${bg}`} />
}

function renderElement(item: FallingElement): ReactNode {
  switch (item.kind) {
    case 'gear':
      return <GoldenGearSymbol />
    case 'bulb':
      return <MiniBulbSymbol />
    case 'tool':
      return <MiniToolSymbol />
    case 'campus':
      return <MiniCampusSymbol />
    case 'particle':
      return <GlowingParticle color={item.particleColor ?? 'cyan'} />
  }
}

export default function HomeFallingBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {FALLING_ELEMENTS.map((item) => (
        <div
          key={item.id}
          className={`absolute ${
            item.fadeEarly ? 'cf-home-fall-track-fade' : 'cf-home-fall-track'
          } ${item.responsiveClass ?? ''}`}
          style={
            {
              left: item.left,
              width: `${item.size}px`,
              height: `${item.size}px`,
              '--cf-fall-dur': item.fallDuration,
              '--cf-fall-delay': item.fallDelay,
              '--cf-home-opacity': item.opacity,
            } as CSSProperties
          }
        >
          <div
            className={`cf-home-fall-sway h-full w-full ${
              item.softBlur ? 'blur-[0.4px]' : ''
            } ${
              item.kind !== 'particle'
                ? 'drop-shadow-[0_6px_14px_rgba(37,99,235,0.14)]'
                : ''
            }`}
            style={
              {
                '--cf-sway-dur': item.swayDuration,
                '--cf-sway-delay': item.swayDelay,
                '--cf-sway-x': item.swayX,
                '--cf-rot-a': item.rotA,
                '--cf-rot-b': item.rotB,
              } as CSSProperties
            }
          >
            {renderElement(item)}
          </div>
        </div>
      ))}
    </div>
  )
}
