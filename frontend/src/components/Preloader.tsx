<<<<<<< HEAD
import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

const DEMO_PRELOADER_DURATION_MS = 5_000
const FADE_OUT_DURATION_MS = 450
=======
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import GoldenGearWrench from '@/components/GoldenGearWrench'
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657

type PreloaderProps = {
  /** Whether the application is still initializing (or blocked on an error). */
  active: boolean
<<<<<<< HEAD
=======
  /** Measurable startup initialization progress (0–100). */
  progress?: number
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
  /** Error message shown when startup initialization fails. */
  error?: string | null
  /** Retries startup initialization after an error. */
  onRetry?: () => void
  /** Lets the user dismiss a non-fatal startup error to inspect public pages. */
  onContinueAnyway?: () => void
<<<<<<< HEAD
  /** Called after the preloader finishes fading out. */
  onComplete?: () => void
}

type ClassroomObjectKind =
  | 'fan'
  | 'bulb'
  | 'projector'
  | 'ac'
  | 'bench'
  | 'chair'
  | 'cctv'

type FallingObjectConfig = {
  id: string
  kind: ClassroomObjectKind
  /** Horizontal position anchored from left or right edge to keep the center clear. */
  anchor: { side: 'left' | 'right'; offset: string }
  /** Desktop size in px (35–65px range), scaled down automatically on mobile. */
  size: number
  fallDuration: string
  fallDelay: string
  swayDuration: string
  swayDelay: string
  swayX: string
  rotA: string
  rotB: string
  opacity: number
  /** Visibility breakpoint class so mobile stays spacious around the logo. */
  responsiveClass?: string
}

const FALLING_OBJECTS: FallingObjectConfig[] = [
  // Left outer corridor
  {
    id: 'fan-left',
    kind: 'fan',
    anchor: { side: 'left', offset: '3%' },
    size: 58,
    fallDuration: '15s',
    fallDelay: '-2.5s',
    swayDuration: '4.4s',
    swayDelay: '-0.8s',
    swayX: '10px',
    rotA: '-10deg',
    rotB: '9deg',
    opacity: 0.94,
  },
  {
    id: 'bulb-left',
    kind: 'bulb',
    anchor: { side: 'left', offset: '11%' },
    size: 42,
    fallDuration: '12.5s',
    fallDelay: '-6.2s',
    swayDuration: '3.6s',
    swayDelay: '-1.4s',
    swayX: '8px',
    rotA: '-12deg',
    rotB: '10deg',
    opacity: 0.92,
    responsiveClass: 'hidden sm:block',
  },
  {
    id: 'projector-left',
    kind: 'projector',
    anchor: { side: 'left', offset: '5%' },
    size: 54,
    fallDuration: '16.5s',
    fallDelay: '-10.8s',
    swayDuration: '4.8s',
    swayDelay: '-2.1s',
    swayX: '11px',
    rotA: '-7deg',
    rotB: '8deg',
    opacity: 0.9,
  },
  {
    id: 'bench-left',
    kind: 'bench',
    anchor: { side: 'left', offset: '14%' },
    size: 62,
    fallDuration: '18s',
    fallDelay: '-4.2s',
    swayDuration: '5.2s',
    swayDelay: '-0.4s',
    swayX: '9px',
    rotA: '-6deg',
    rotB: '7deg',
    opacity: 0.88,
    responsiveClass: 'hidden md:block',
  },
  {
    id: 'cctv-left',
    kind: 'cctv',
    anchor: { side: 'left', offset: '8%' },
    size: 44,
    fallDuration: '13.5s',
    fallDelay: '-12.4s',
    swayDuration: '3.9s',
    swayDelay: '-1.7s',
    swayX: '9px',
    rotA: '-11deg',
    rotB: '9deg',
    opacity: 0.9,
    responsiveClass: 'hidden sm:block',
  },
  {
    id: 'ac-left',
    kind: 'ac',
    anchor: { side: 'left', offset: '17%' },
    size: 56,
    fallDuration: '17s',
    fallDelay: '-8.6s',
    swayDuration: '4.6s',
    swayDelay: '-2.6s',
    swayX: '8px',
    rotA: '-5deg',
    rotB: '6deg',
    opacity: 0.86,
    responsiveClass: 'hidden lg:block',
  },
  {
    id: 'chair-left',
    kind: 'chair',
    anchor: { side: 'left', offset: '2.5%' },
    size: 44,
    fallDuration: '14.5s',
    fallDelay: '-14s',
    swayDuration: '4.1s',
    swayDelay: '-0.6s',
    swayX: '7px',
    rotA: '-9deg',
    rotB: '11deg',
    opacity: 0.9,
  },

  // Right outer corridor
  {
    id: 'ac-right',
    kind: 'ac',
    anchor: { side: 'right', offset: '3%' },
    size: 58,
    fallDuration: '16s',
    fallDelay: '-3.1s',
    swayDuration: '4.5s',
    swayDelay: '-1.1s',
    swayX: '10px',
    rotA: '-6deg',
    rotB: '7deg',
    opacity: 0.92,
  },
  {
    id: 'chair-right',
    kind: 'chair',
    anchor: { side: 'right', offset: '12%' },
    size: 46,
    fallDuration: '13.8s',
    fallDelay: '-7.4s',
    swayDuration: '3.8s',
    swayDelay: '-0.5s',
    swayX: '9px',
    rotA: '-10deg',
    rotB: '8deg',
    opacity: 0.9,
    responsiveClass: 'hidden sm:block',
  },
  {
    id: 'cctv-right',
    kind: 'cctv',
    anchor: { side: 'right', offset: '4.5%' },
    size: 46,
    fallDuration: '14.2s',
    fallDelay: '-11.2s',
    swayDuration: '4.2s',
    swayDelay: '-2.0s',
    swayX: '9px',
    rotA: '-9deg',
    rotB: '11deg',
    opacity: 0.92,
  },
  {
    id: 'projector-right',
    kind: 'projector',
    anchor: { side: 'right', offset: '15%' },
    size: 54,
    fallDuration: '17.2s',
    fallDelay: '-5.4s',
    swayDuration: '5.0s',
    swayDelay: '-1.5s',
    swayX: '8px',
    rotA: '-8deg',
    rotB: '7deg',
    opacity: 0.88,
    responsiveClass: 'hidden md:block',
  },
  {
    id: 'bulb-right',
    kind: 'bulb',
    anchor: { side: 'right', offset: '8%' },
    size: 40,
    fallDuration: '12s',
    fallDelay: '-9.3s',
    swayDuration: '3.5s',
    swayDelay: '-0.9s',
    swayX: '10px',
    rotA: '-12deg',
    rotB: '12deg',
    opacity: 0.94,
    responsiveClass: 'hidden sm:block',
  },
  {
    id: 'bench-right',
    kind: 'bench',
    anchor: { side: 'right', offset: '17%' },
    size: 62,
    fallDuration: '18.5s',
    fallDelay: '-13.8s',
    swayDuration: '5.1s',
    swayDelay: '-2.3s',
    swayX: '8px',
    rotA: '-6deg',
    rotB: '6deg',
    opacity: 0.86,
    responsiveClass: 'hidden lg:block',
  },
  {
    id: 'fan-right',
    kind: 'fan',
    anchor: { side: 'right', offset: '2.5%' },
    size: 52,
    fallDuration: '15.6s',
    fallDelay: '-1.2s',
    swayDuration: '4.3s',
    swayDelay: '-1.8s',
    swayX: '9px',
    rotA: '-9deg',
    rotB: '10deg',
    opacity: 0.9,
  },
]

function MiniCeilingFan() {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-metal`} x1="16" y1="8" x2="48" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="45%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <linearGradient id={`${uid}-blade`} x1="6" y1="24" x2="58" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="55%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id={`${uid}-hub`} x1="22" y1="24" x2="42" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="52%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>
      {/* Brushed silver canopy & rod with electric-blue collar */}
      <ellipse cx="32" cy="9" rx="8.2" ry="3.2" fill={`url(#${uid}-metal)`} stroke="#475569" strokeWidth="0.9" />
      <rect x="30" y="10" width="4" height="14" rx="2" fill={`url(#${uid}-metal)`} stroke="#475569" strokeWidth="0.85" />
      <rect x="29.4" y="21.5" width="5.2" height="2.6" rx="1" fill="#2563EB" />
      <line x1="31.2" y1="11" x2="31.2" y2="21" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="0.9" />
      {/* Left metallic silver blade with electric-blue accent tip */}
      <path d="M27 30 L8 24.8 C5.8 24.2 4.8 26.6 6.8 28.4 L25 34.2 Z" fill={`url(#${uid}-blade)`} stroke="#475569" strokeWidth="0.95" strokeLinejoin="round" />
      <path d="M8.8 26.2 L16.2 28.4" stroke="#2563EB" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M17.5 28.8 L24 30.8" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.85" />
      {/* Right metallic silver blade with electric-blue accent tip */}
      <path d="M37 30 L56 24.8 C58.2 24.2 59.2 26.6 57.2 28.4 L39 34.2 Z" fill={`url(#${uid}-blade)`} stroke="#475569" strokeWidth="0.95" strokeLinejoin="round" />
      <path d="M55.2 26.2 L47.8 28.4" stroke="#2563EB" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M46.5 28.8 L40 30.8" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.85" />
      {/* Front-bottom metallic silver blade with electric-blue accent tip */}
      <path d="M29 35 L24.8 53 C24.4 55.4 27.6 56.2 29.4 54 L35.2 35.5 Z" fill={`url(#${uid}-blade)`} stroke="#475569" strokeWidth="0.95" strokeLinejoin="round" />
      <path d="M27.3 52 L29 45.2" stroke="#2563EB" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M29.4 43.2 L31.2 37" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.85" />
      {/* Deep navy 3D motor housing with cyan ring highlight */}
      <ellipse cx="32" cy="31.5" rx="10" ry="5.8" fill={`url(#${uid}-hub)`} stroke="#0F172A" strokeWidth="1" />
      <ellipse cx="32" cy="29.4" rx="7.6" ry="3.4" fill="#3B82F6" fillOpacity="0.35" />
      <ellipse cx="32" cy="32.2" rx="7.2" ry="2.8" fill="none" stroke="#22D3EE" strokeWidth="1" strokeOpacity="0.9" />
      <ellipse cx="32" cy="34.4" rx="3.4" ry="1.4" fill="#22D3EE" />
    </svg>
  )
}

function MiniLedBulb() {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-halo`} cx="50%" cy="40%" r="50%">
          <stop offset="0%" stopColor="#FACC15" stopOpacity="0.45" />
          <stop offset="60%" stopColor="#FDE047" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-dome`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="40%" stopColor="#FEF08A" />
          <stop offset="78%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#F59E0B" />
        </radialGradient>
        <linearGradient id={`${uid}-collar`} x1="20" y1="36" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="55%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <linearGradient id={`${uid}-screw`} x1="24" y1="45" x2="40" y2="57" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="50%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>
      {/* Subtle warm yellow light glow */}
      <circle cx="32" cy="24" r="24" fill={`url(#${uid}-halo)`} />
      {/* Translucent warm-golden glass dome */}
      <path
        d="M17 25 C17 15.5 23.7 8.5 32 8.5 C40.3 8.5 47 15.5 47 25 C47 30.8 43.2 34.4 41.8 37.5 H22.2 C20.8 34.4 17 30.8 17 25 Z"
        fill={`url(#${uid}-dome)`}
        fillOpacity="0.9"
        stroke="#D97706"
        strokeWidth="1.05"
      />
      {/* Glowing internal filament */}
      <path d="M27.5 34 L29 22.5 L32 25.5 L35 22.5 L36.5 34" stroke="#B45309" strokeOpacity="0.7" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="32" cy="22" r="3.6" fill="#FFFFFF" fillOpacity="0.7" />
      {/* Specular curved glass reflection */}
      <path d="M21.8 23 C21.8 17.2 25.3 13 30 11.8" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.95" />
      <circle cx="24.2" cy="27.5" r="1.2" fill="#FFFFFF" fillOpacity="0.9" />
      {/* Metallic silver heatsink collar */}
      <path d="M22 37.5 H42 L40.5 45.5 H23.5 L22 37.5 Z" fill={`url(#${uid}-collar)`} stroke="#475569" strokeWidth="0.95" strokeLinejoin="round" />
      <line x1="23" y1="40.5" x2="41" y2="40.5" stroke="#FFFFFF" strokeOpacity="0.75" strokeWidth="0.9" />
      <line x1="23.5" y1="43" x2="40.5" y2="43" stroke="#64748B" strokeOpacity="0.7" strokeWidth="0.9" />
      {/* Ribbed metallic silver screw base */}
      <rect x="25.2" y="45.5" width="13.6" height="9" rx="2.5" fill={`url(#${uid}-screw)`} stroke="#475569" strokeWidth="0.9" />
      <path d="M25.5 48.2 L38.5 47.4 M25.5 51 L38.5 50.2 M25.5 53.6 L38.5 52.8" stroke="#F8FAFC" strokeWidth="1" strokeLinecap="round" />
      {/* Dark contact tip */}
      <path d="M28.5 54.5 H35.5 L34 57.5 H30 L28.5 54.5 Z" fill="#1E293B" />
    </svg>
  )
}

function MiniProjector() {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-top`} x1="12" y1="16" x2="54" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="55%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <linearGradient id={`${uid}-front`} x1="10" y1="30" x2="54" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="55%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <radialGradient id={`${uid}-lens`} cx="38%" cy="36%" r="65%">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="40%" stopColor="#06B6D4" />
          <stop offset="75%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#0F172A" />
        </radialGradient>
      </defs>
      {/* Metallic silver beveled top */}
      <path d="M12 28 L25 18 H53 L43 29 H12 Z" fill={`url(#${uid}-top)`} stroke="#334155" strokeWidth="0.95" strokeLinejoin="round" />
      {/* Graphite grey front & dark slate side faces */}
      <path d="M12 28 H43 V44 H12 C10.6 44 9.5 42.9 9.5 41.5 V30.5 C9.5 29.1 10.6 28 12 28 Z" fill={`url(#${uid}-front)`} stroke="#1E293B" strokeWidth="0.95" strokeLinejoin="round" />
      <path d="M43 29 L53 18 V34 L43 44 V29 Z" fill="#334155" stroke="#1E293B" strokeWidth="0.95" strokeLinejoin="round" />
      {/* Glossy metallic bevel highlight */}
      <line x1="15" y1="26.8" x2="41.5" y2="26.8" stroke="#F8FAFC" strokeOpacity="0.85" strokeWidth="1.1" strokeLinecap="round" />
      {/* Purple detailing accent strip & status LED */}
      <path d="M29 22.5 H41 L38.5 25 H26.5 L29 22.5 Z" fill="#8B5CF6" fillOpacity="0.85" />
      <circle cx="15" cy="30.6" r="1.2" fill="#22D3EE" />
      <circle cx="18.4" cy="30.6" r="1.2" fill="#A855F7" />
      {/* Side ventilation louvers */}
      <line x1="45.8" y1="27" x2="50.5" y2="22.5" stroke="#94A3B8" strokeWidth="1.15" strokeLinecap="round" />
      <line x1="45.8" y1="31" x2="50.5" y2="26.5" stroke="#94A3B8" strokeWidth="1.15" strokeLinecap="round" />
      <line x1="45.8" y1="35" x2="50.5" y2="30.5" stroke="#94A3B8" strokeWidth="1.15" strokeLinecap="round" />
      {/* Front intake grille */}
      <rect x="13.5" y="33.5" width="9" height="6" rx="1.2" fill="#0F172A" stroke="#64748B" strokeWidth="0.7" />
      {/* Glowing cyan/electric-blue optical lens barrel */}
      <circle cx="32.5" cy="36" r="7.2" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
      <circle cx="32.5" cy="36" r="5.3" fill={`url(#${uid}-lens)`} stroke="#22D3EE" strokeWidth="0.9" />
      <circle cx="30.7" cy="34.2" r="1.6" fill="#FFFFFF" fillOpacity="0.95" />
      <circle cx="34.5" cy="37.8" r="0.9" fill="#67E8F9" fillOpacity="0.85" />
    </svg>
  )
}

function MiniSplitAc() {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-body`} x1="8" y1="16" x2="56" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#EFF6FF" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </linearGradient>
        <linearGradient id={`${uid}-panel`} x1="9" y1="26" x2="47" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="55%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id={`${uid}-side`} x1="48" y1="18" x2="57" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
      </defs>
      {/* Pearl white top bevel with light-blue border */}
      <path d="M9 22 L16 17 H53 L48 22 H9 Z" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="1" strokeLinejoin="round" />
      {/* Main pearl white unit body with crisp light-blue border */}
      <rect x="7.5" y="22" width="41.5" height="19.5" rx="3.2" fill={`url(#${uid}-body)`} stroke="#3B82F6" strokeWidth="1.05" />
      {/* Right depth side */}
      <path d="M49 22 L54.5 17.5 V36 L49 41.5 V22 Z" fill={`url(#${uid}-side)`} stroke="#3B82F6" strokeWidth="0.95" strokeLinejoin="round" />
      {/* Silver-grey recessed front panel */}
      <rect x="10.5" y="25.5" width="35.5" height="7.5" rx="1.6" fill={`url(#${uid}-panel)`} stroke="#94A3B8" strokeWidth="0.8" />
      <line x1="12" y1="27" x2="38" y2="27" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="1" strokeLinecap="round" />
      {/* Cyan & blue status indicators */}
      <circle cx="41.5" cy="29.2" r="1.3" fill="#06B6D4" />
      <circle cx="44.2" cy="29.2" r="1" fill="#2563EB" />
      {/* Dark navy air outlet & louver blade */}
      <rect x="10.5" y="34.8" width="35.5" height="4.8" rx="1.5" fill="#0F172A" stroke="#1E3A8A" strokeWidth="0.8" />
      <line x1="12.5" y1="37.2" x2="44" y2="37.2" stroke="#93C5FD" strokeWidth="1.2" strokeLinecap="round" />
      {/* Crisp cool-blue air waves */}
      <path d="M18 44.8 Q20 48 18 51" stroke="#0284C7" strokeOpacity="0.7" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M28 45.2 Q30 49 28 52.5" stroke="#2563EB" strokeOpacity="0.65" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M38 44.8 Q40 48 38 51" stroke="#06B6D4" strokeOpacity="0.7" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

function MiniClassroomBench() {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-wood-top`} x1="10" y1="14" x2="54" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="55%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id={`${uid}-wood-seat`} x1="12" y1="30" x2="52" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="50%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
      </defs>
      {/* Dark metallic grey steel frame & crossbars */}
      <path d="M14 27 V49 M24 31 V53 M46 21 V43 M54 25 V47" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M14 45 L24 49 M46 39 L54 43 M18 39 L46 32" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M14 27 V48 M24 31 V52" stroke="#94A3B8" strokeOpacity="0.45" strokeWidth="0.8" strokeLinecap="round" />
      {/* Desk / backrest natural warm wooden brown top */}
      <path d="M8 23 L38 14 L56 21 L26 30 L8 23 Z" fill={`url(#${uid}-wood-top)`} stroke="#78350F" strokeWidth="0.95" strokeLinejoin="round" />
      <path d="M8 23 L26 30 V33.8 L8 26.8 V23 Z" fill="#92400E" stroke="#451A03" strokeWidth="0.85" strokeLinejoin="round" />
      <path d="M26 30 L56 21 V24.8 L26 33.8 V30 Z" fill="#78350F" stroke="#451A03" strokeWidth="0.85" strokeLinejoin="round" />
      {/* Subtle wood grain & edge sheen */}
      <line x1="15" y1="22.8" x2="38" y2="16.2" stroke="#FDE68A" strokeOpacity="0.65" strokeWidth="1.1" strokeLinecap="round" />
      <line x1="21" y1="25" x2="43" y2="18.6" stroke="#78350F" strokeOpacity="0.55" strokeWidth="0.8" strokeLinecap="round" />
      {/* Natural warm wooden brown bench seat */}
      <path d="M13 37 L37 30 L51 35.5 L27 42.5 L13 37 Z" fill={`url(#${uid}-wood-seat)`} stroke="#78350F" strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M13 37 L27 42.5 V45.2 L13 39.7 V37 Z" fill="#92400E" stroke="#451A03" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M27 42.5 L51 35.5 V38.2 L27 45.2 V42.5 Z" fill="#78350F" stroke="#451A03" strokeWidth="0.8" strokeLinejoin="round" />
      <line x1="19" y1="36.8" x2="37" y2="31.8" stroke="#FDE68A" strokeOpacity="0.55" strokeWidth="1" strokeLinecap="round" />
    </svg>
  )
}

function MiniClassroomChair() {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-back`} x1="20" y1="10" x2="44" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E40AF" />
        </linearGradient>
        <linearGradient id={`${uid}-seat`} x1="16" y1="31" x2="46" y2="43" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id={`${uid}-silver`} x1="18" y1="24" x2="42" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="50%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>
      {/* Metallic silver back & front legs */}
      <path d="M23 26 V52 M41 22 V48" stroke="#64748B" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M18 39 V55 M36 42 V56" stroke={`url(#${uid}-silver)`} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M18 39 V54.5 M36 42 V55.5" stroke="#475569" strokeOpacity="0.6" strokeWidth="0.9" strokeLinecap="round" />
      {/* Royal blue ergonomic 3D backrest */}
      <path d="M22 14 C22 12 24 10.5 26 10.5 H40 C42 10.5 43.5 12 43.5 14 V24.5 C43.5 26.2 42 27.5 40 27.5 H25.5 C23.5 27.5 22 26.2 22 24.5 V14 Z" fill={`url(#${uid}-back)`} stroke="#1E3A8A" strokeWidth="1" />
      <path d="M25.5 13.5 H38.5" stroke="#93C5FD" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.9" />
      {/* Royal blue contoured 3D seat */}
      <path d="M16 36.5 L26 31.5 H44.5 L36.5 39 H17.5 C16 39 15 37.5 16 36.5 Z" fill={`url(#${uid}-seat)`} stroke="#1E3A8A" strokeWidth="1" strokeLinejoin="round" />
      <path d="M16.5 39 H36.5 V41.8 H18.5 C17 41.8 16.5 40.8 16.5 39 Z" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="0.85" />
      <path d="M36.5 39 L44.5 31.5 V34.3 L36.5 41.8 V39 Z" fill="#1E3A8A" stroke="#0F172A" strokeOpacity="0.45" strokeWidth="0.85" strokeLinejoin="round" />
      <line x1="20" y1="36.2" x2="36" y2="33" stroke="#BAE6FD" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  )
}

function MiniCctvCamera() {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-cam`} x1="14" y1="18" x2="50" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="55%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <radialGradient id={`${uid}-lens`} cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="40%" stopColor="#06B6D4" />
          <stop offset="75%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#0F172A" />
        </radialGradient>
      </defs>
      {/* Metallic silver mounting bracket & arm */}
      <rect x="9.5" y="25" width="5" height="17" rx="1.8" fill="#94A3B8" stroke="#334155" strokeWidth="0.95" />
      <path d="M14.5 35 H24 L27 29" stroke="#64748B" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 34.5 H23.5" stroke="#E2E8F0" strokeOpacity="0.7" strokeWidth="1" strokeLinecap="round" />
      {/* Graphite grey cylindrical 3D camera body */}
      <g transform="rotate(14 35 28)">
        {/* Metallic silver visor hood */}
        <path d="M18 19 H47 L51.5 24 H18 V19 Z" fill="#CBD5E1" stroke="#334155" strokeWidth="0.95" strokeLinejoin="round" />
        {/* Graphite grey housing */}
        <rect x="17" y="22" width="30" height="14.5" rx="4" fill={`url(#${uid}-cam)`} stroke="#1E293B" strokeWidth="1" />
        <line x1="20" y1="24.2" x2="43" y2="24.2" stroke="#CBD5E1" strokeOpacity="0.75" strokeWidth="1.2" strokeLinecap="round" />
        {/* Active status LED */}
        <circle cx="23" cy="28.5" r="1.4" fill="#22D3EE" />
        {/* Glowing cyan-blue lens */}
        <ellipse cx="47.5" cy="29.2" rx="4.4" ry="6.6" fill="#0F172A" stroke="#64748B" strokeWidth="0.95" />
        <ellipse cx="48.2" cy="29.2" rx="2.9" ry="4.7" fill={`url(#${uid}-lens)`} stroke="#22D3EE" strokeWidth="0.6" />
        <circle cx="47.4" cy="27.3" r="1.2" fill="#FFFFFF" fillOpacity="0.95" />
      </g>
    </svg>
  )
}

function ClassroomObjectIcon({ kind }: { kind: ClassroomObjectKind }): ReactNode {
  switch (kind) {
    case 'fan':
      return <MiniCeilingFan />
    case 'bulb':
      return <MiniLedBulb />
    case 'projector':
      return <MiniProjector />
    case 'ac':
      return <MiniSplitAc />
    case 'bench':
      return <MiniClassroomBench />
    case 'chair':
      return <MiniClassroomChair />
    case 'cctv':
      return <MiniCctvCamera />
  }
=======
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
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
<<<<<<< HEAD
  { top: '14%', left: '12%', size: 4, color: '#16D9FF', duration: '5.4s', delay: '0s', dx: '6px', dy: '-12px' },
=======
  { top: '14%', left: '12%', size: 3.5, color: '#16D9FF', duration: '5.4s', delay: '0s', dx: '6px', dy: '-12px' },
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
  { top: '22%', left: '84%', size: 3, color: '#B66BFF', duration: '6.2s', delay: '0.6s', dx: '-8px', dy: '-10px' },
  { top: '34%', left: '8%', size: 3, color: '#075BFF', duration: '5.8s', delay: '1.1s', dx: '8px', dy: '-8px' },
  { top: '18%', left: '66%', size: 2.5, color: '#16D9FF', duration: '4.9s', delay: '0.4s', dx: '-5px', dy: '-11px' },
  { top: '26%', left: '28%', size: 2.5, color: '#8A35FF', duration: '6.4s', delay: '0.9s', dx: '5px', dy: '-9px' },
  { top: '72%', left: '14%', size: 3.5, color: '#8A35FF', duration: '5.5s', delay: '0.3s', dx: '7px', dy: '-10px' },
  { top: '80%', left: '26%', size: 2.5, color: '#16D9FF', duration: '6.1s', delay: '1.4s', dx: '-6px', dy: '-8px' },
<<<<<<< HEAD
  { top: '76%', left: '86%', size: 4, color: '#16D9FF', duration: '5.2s', delay: '0.8s', dx: '-7px', dy: '-12px' },
=======
  { top: '76%', left: '86%', size: 3.5, color: '#16D9FF', duration: '5.2s', delay: '0.8s', dx: '-7px', dy: '-12px' },
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
  { top: '62%', left: '90%', size: 3, color: '#B66BFF', duration: '6.6s', delay: '0.2s', dx: '-8px', dy: '-9px' },
  { top: '48%', left: '92%', size: 2.5, color: '#075BFF', duration: '5.7s', delay: '1.6s', dx: '-6px', dy: '-7px' },
  { top: '54%', left: '6%', size: 3, color: '#16D9FF', duration: '6.0s', delay: '0.5s', dx: '6px', dy: '-11px' },
  { top: '86%', left: '68%', size: 3, color: '#8A35FF', duration: '5.3s', delay: '1.2s', dx: '-5px', dy: '-10px' },
]

<<<<<<< HEAD
function GoldenGear() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="cf-preloader-gear size-5 shrink-0 drop-shadow-[0_2px_6px_rgba(245,158,11,0.35)]"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cf-golden-gear" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path
        d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 0 0-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 0 0-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 0 0-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 0 0-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 0 0 1.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065Z"
        fill="url(#cf-golden-gear)"
        stroke="#D97706"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" fill="#FFFFFF" stroke="#D97706" strokeWidth="1.3" />
    </svg>
  )
}

/**
 * Full-screen brand preloader matching the white CampusFix theme and official
 * logo identity. Enforces a smooth, controlled 5-second 0% -> 100% progress
 * animation on initial load so API responses never prematurely dismiss it.
 */
export default function Preloader({
  active,
  error,
  onRetry,
  onContinueAnyway,
  onComplete,
}: PreloaderProps) {
  const [rendered, setRendered] = useState(true)
  const [visible, setVisible] = useState(true)
  const [progress, setProgress] = useState(0)
  const [demoComplete, setDemoComplete] = useState(false)

  const startTimeRef = useRef<number | null>(null)
  const rafIdRef = useRef<number | null>(null)
  const fadeTimeoutRef = useRef<number | null>(null)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  // Keep the preloader open until BOTH the 5-second progress animation has
  // completed AND startup initialization has settled (or an error is active).
  const shouldStayOpen = !demoComplete || active || Boolean(error)
  const showError = demoComplete && Boolean(error)
  const displayPercent = Math.min(100, Math.round(progress))

  if (shouldStayOpen && !rendered) {
    setRendered(true)
  }

  // Controlled 5-second progress animation driven by performance.now() + rAF.
  // Re-renders when `active` flips do not restart or interrupt the timer.
  useEffect(() => {
    if (!rendered || demoComplete) {
      return
    }

    if (rafIdRef.current !== null) {
      return
    }

    if (startTimeRef.current === null) {
      startTimeRef.current = performance.now()
    }

    const tick = (now: number) => {
      const start = startTimeRef.current ?? now
      const elapsed = Math.max(0, now - start)
      const ratio = Math.min(1, elapsed / DEMO_PRELOADER_DURATION_MS)
      const nextProgress = ratio * 100

      setProgress(nextProgress)

      if (ratio >= 1) {
        rafIdRef.current = null
        setDemoComplete(true)
        return
      }

      rafIdRef.current = window.requestAnimationFrame(tick)
    }

    rafIdRef.current = window.requestAnimationFrame(tick)

    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current)
        rafIdRef.current = null
      }
    }
  }, [rendered, demoComplete])

  // Subtle fade-in while open and smooth fade-out once 10s + startup complete.
  useEffect(() => {
    if (fadeTimeoutRef.current !== null) {
      window.clearTimeout(fadeTimeoutRef.current)
      fadeTimeoutRef.current = null
    }

    if (shouldStayOpen) {
      const showFrame = window.requestAnimationFrame(() => setVisible(true))
      return () => window.cancelAnimationFrame(showFrame)
    }

=======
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

>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

<<<<<<< HEAD
    const hideFrame = window.requestAnimationFrame(() => setVisible(false))
    fadeTimeoutRef.current = window.setTimeout(
      () => {
        fadeTimeoutRef.current = null
        setRendered(false)
        onCompleteRef.current?.()
      },
      prefersReducedMotion ? 0 : FADE_OUT_DURATION_MS,
    )

    return () => {
      window.cancelAnimationFrame(hideFrame)
      if (fadeTimeoutRef.current !== null) {
        window.clearTimeout(fadeTimeoutRef.current)
        fadeTimeoutRef.current = null
      }
    }
  }, [shouldStayOpen])
=======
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
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657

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

<<<<<<< HEAD
  const handleRetry = () => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current)
      rafIdRef.current = null
    }
    startTimeRef.current = null
    setProgress(0)
    setDemoComplete(false)
    onRetry?.()
  }

  if (!rendered) return null

  return (
    <div
      className={`cf-preloader-backdrop fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden px-4 py-8 text-[#0f172a] transition-opacity duration-450 ease-out motion-reduce:transition-none ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
      role={showError ? 'alertdialog' : 'status'}
      aria-modal={showError ? 'true' : undefined}
      aria-busy={shouldStayOpen && !showError}
=======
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
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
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
<<<<<<< HEAD
        {/* Top-left blue & cyan wave */}
        <svg
          viewBox="0 0 600 400"
          className="absolute -top-12 -left-16 h-[220px] w-[340px] opacity-55 sm:h-[300px] sm:w-[460px] lg:h-[380px] lg:w-[580px]"
=======
        <svg
          viewBox="0 0 600 400"
          className="absolute -top-12 -left-16 h-[220px] w-[340px] opacity-50 sm:h-[300px] sm:w-[460px] lg:h-[380px] lg:w-[580px]"
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
          fill="none"
        >
          <defs>
            <linearGradient id="cf-wave-tl" x1="0" y1="0" x2="1" y2="1">
<<<<<<< HEAD
              <stop offset="0%" stopColor="#16D9FF" stopOpacity="0.26" />
              <stop offset="55%" stopColor="#075BFF" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
=======
              <stop offset="0%" stopColor="#16D9FF" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#075BFF" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#07164A" stopOpacity="0" />
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
            </linearGradient>
          </defs>
          <path
            d="M0 0 H520 C420 90 310 110 210 190 C120 262 72 325 0 380 Z"
            fill="url(#cf-wave-tl)"
          />
          <path
            d="M0 245 C115 215 190 155 280 95 C350 48 420 22 505 0"
            stroke="#16D9FF"
<<<<<<< HEAD
            strokeOpacity="0.28"
=======
            strokeOpacity="0.25"
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
            strokeWidth="1.5"
          />
        </svg>

<<<<<<< HEAD
        {/* Bottom-right electric blue & violet wave */}
        <svg
          viewBox="0 0 600 400"
          className="absolute -right-16 -bottom-12 h-[220px] w-[340px] opacity-60 sm:h-[300px] sm:w-[460px] lg:h-[380px] lg:w-[580px]"
=======
        <svg
          viewBox="0 0 600 400"
          className="absolute -right-16 -bottom-12 h-[220px] w-[340px] opacity-55 sm:h-[300px] sm:w-[460px] lg:h-[380px] lg:w-[580px]"
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
          fill="none"
        >
          <defs>
            <linearGradient id="cf-wave-br" x1="1" y1="1" x2="0" y2="0">
<<<<<<< HEAD
              <stop offset="0%" stopColor="#8A35FF" stopOpacity="0.24" />
              <stop offset="55%" stopColor="#B66BFF" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
=======
              <stop offset="0%" stopColor="#8A35FF" stopOpacity="0.48" />
              <stop offset="55%" stopColor="#075BFF" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#050B2E" stopOpacity="0" />
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
            </linearGradient>
          </defs>
          <path
            d="M600 400 H80 C180 310 290 290 390 210 C480 138 528 75 600 20 Z"
            fill="url(#cf-wave-br)"
          />
          <path
            d="M600 155 C485 185 410 245 320 305 C250 352 180 378 95 400"
            stroke="#B66BFF"
<<<<<<< HEAD
            strokeOpacity="0.3"
=======
            strokeOpacity="0.26"
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
            strokeWidth="1.5"
          />
        </svg>

<<<<<<< HEAD
        {/* Subtle network traces near outer corners */}
        <svg
          viewBox="0 0 1200 800"
          className="absolute inset-0 h-full w-full opacity-35"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <path
            d="M60 150 H165 L205 190 H275"
            stroke="#16D9FF"
            strokeOpacity="0.25"
            strokeWidth="1"
          />
          <circle cx="165" cy="150" r="2.5" fill="#16D9FF" fillOpacity="0.55" />
          <circle cx="275" cy="190" r="2.5" fill="#075BFF" fillOpacity="0.6" />

          <path
            d="M1140 650 H1020 L980 610 H910"
            stroke="#B66BFF"
            strokeOpacity="0.28"
            strokeWidth="1"
          />
          <circle cx="1020" cy="650" r="2.5" fill="#B66BFF" fillOpacity="0.6" />
          <circle cx="910" cy="610" r="2.5" fill="#8A35FF" fillOpacity="0.6" />
        </svg>

        {/* Soft ambient blur orbs */}
        <div className="absolute -top-28 -left-24 size-80 rounded-full bg-[#16D9FF]/14 blur-3xl sm:size-[26rem]" />
        <div className="absolute -right-24 -bottom-28 size-80 rounded-full bg-[#A78BFA]/16 blur-3xl sm:size-[28rem]" />

        {/* Floating glowing particles around perimeter */}
=======
        <div className="absolute -top-28 -left-24 size-80 rounded-full bg-[#075BFF]/18 blur-3xl sm:size-[26rem]" />
        <div className="absolute -right-24 -bottom-28 size-80 rounded-full bg-[#8A35FF]/20 blur-3xl sm:size-[28rem]" />

>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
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

<<<<<<< HEAD
      {/* Falling miniature 3D classroom objects along outer edges (never overlapping center) */}
      <div
        className="pointer-events-none absolute inset-0 z-[2] overflow-hidden"
        aria-hidden="true"
      >
        {FALLING_OBJECTS.map((item) => {
          const anchorStyle: CSSProperties =
            item.anchor.side === 'left'
              ? { left: item.anchor.offset }
              : { right: item.anchor.offset }

          return (
            <div
              key={item.id}
              className={`cf-preloader-fall-track absolute ${item.responsiveClass ?? ''}`}
              style={
                {
                  ...anchorStyle,
                  width: `${item.size}px`,
                  height: `${item.size}px`,
                  '--cf-fall-dur': item.fallDuration,
                  '--cf-fall-delay': item.fallDelay,
                  '--cf-item-opacity': item.opacity,
                } as CSSProperties
              }
            >
              <div
                className="cf-preloader-fall-sway h-full w-full scale-75 drop-shadow-[0_10px_18px_rgba(15,23,42,0.16)] drop-shadow-[0_4px_8px_rgba(37,99,235,0.12)] sm:scale-100"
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
                <ClassroomObjectIcon kind={item.kind} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Central stage: orbital rings, radial glow, official CampusFix logo */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center justify-center text-center">
        <div className="relative flex items-center justify-center">
          {/* Soft radial glow behind the central logo */}
=======
      {/* Central balanced composition */}
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center justify-center text-center">
        <div className="relative flex items-center justify-center">
          {/* Soft blue-purple radial glow behind the central logo */}
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
          <div
            className="cf-preloader-aura pointer-events-none absolute -inset-8 rounded-full sm:-inset-12"
            style={{
              background:
<<<<<<< HEAD
                'radial-gradient(circle, rgba(22,217,255,0.22) 0%, rgba(7,91,255,0.18) 38%, rgba(138,53,255,0.14) 64%, transparent 76%)',
=======
                'radial-gradient(circle, rgba(22,217,255,0.2) 0%, rgba(7,91,255,0.18) 38%, rgba(138,53,255,0.14) 64%, transparent 76%)',
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
              filter: 'blur(26px)',
            }}
            aria-hidden="true"
          />

<<<<<<< HEAD
          {/* Outer animated circular orbital ring */}
          <div
            className="cf-preloader-orbit-cw pointer-events-none absolute size-[280px] rounded-full border border-[#16D9FF]/20 sm:size-[390px] md:size-[440px] lg:size-[480px]"
            style={{
              boxShadow: 'inset 0 0 28px rgba(22, 217, 255, 0.08)',
            }}
            aria-hidden="true"
          >
            <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-[#16D9FF] shadow-[0_0_12px_#16D9FF]" />
            <span className="absolute right-8 bottom-7 size-1.5 rounded-full bg-[#B66BFF] shadow-[0_0_10px_#B66BFF]" />
          </div>

          {/* Inner counter-rotating dashed orbital ring */}
          <div
            className="cf-preloader-orbit-ccw pointer-events-none absolute size-[224px] rounded-full border border-dashed border-[#8A35FF]/30 sm:size-[315px] md:size-[355px] lg:size-[390px]"
            aria-hidden="true"
          >
            <span className="absolute top-1/2 -left-1 size-1.5 -translate-y-1/2 rounded-full bg-[#075BFF] shadow-[0_0_10px_#075BFF]" />
          </div>

          {/* Official CampusFix logo (uncropped, aspect ratio preserved) */}
          <div className="cf-preloader-logo-stage relative z-10 w-[min(86vw,340px)] overflow-hidden rounded-3xl border border-slate-200/80 shadow-[0_20px_50px_-15px_rgba(37,99,235,0.22),0_10px_25px_-10px_rgba(138,53,255,0.16)] sm:w-[420px] md:w-[470px] lg:w-[520px]">
            <img
              src="/campusfix-logo.png"
              alt="CampusFix — Smart Campus Maintenance System. Making every classroom better."
=======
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
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
              width={1536}
              height={1024}
              decoding="sync"
              fetchPriority="high"
<<<<<<< HEAD
              className="aspect-[3/2] h-auto w-full select-none object-contain"
=======
              style={{
                maskImage:
                  'radial-gradient(ellipse 50% 50% at 50% 50%, #000 72%, rgba(0, 0, 0, 0.55) 86%, transparent 99%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 50% 50% at 50% 50%, #000 72%, rgba(0, 0, 0, 0.55) 86%, transparent 99%)',
              }}
              className="aspect-[3/2] h-auto w-full select-none object-contain drop-shadow-[0_12px_32px_rgba(7,91,255,0.28)]"
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
              draggable={false}
            />
          </div>
        </div>

<<<<<<< HEAD
        {/* Below the logo: loading status or initialization error recovery */}
        {showError ? (
          <div
            role="alert"
            className="cf-preloader-error mt-4 w-full max-w-md rounded-2xl border border-slate-200 bg-white/88 px-5 py-4 text-center text-[#0f172a] shadow-[0_16px_44px_rgba(15,23,42,0.08)] backdrop-blur-md"
          >
            <div className="mx-auto mb-2 flex size-9 items-center justify-center rounded-full border border-violet-200 bg-violet-50 text-violet-600">
              <AlertTriangle className="size-4" />
            </div>
            <p className="text-sm font-semibold text-[#0f172a]">
              Unable to initialize CampusFix
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
=======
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
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
              {error}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              {onRetry ? (
                <button
                  type="button"
<<<<<<< HEAD
                  onClick={handleRetry}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#06b6d4] via-[#2563eb] to-[#7c3aed] px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_-6px_rgba(37,99,235,0.45)] transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
=======
                  onClick={onRetry}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#16D9FF] via-[#075BFF] to-[#8A35FF] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(7,91,255,0.5)] transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16D9FF]"
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
                >
                  <RefreshCw className="size-3.5" />
                  Retry initialization
                </button>
              ) : null}
              {onContinueAnyway ? (
                <button
                  type="button"
                  onClick={onContinueAnyway}
<<<<<<< HEAD
                  className="inline-flex items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-cyan-300 hover:bg-[#F7F8FC] hover:text-[#0f172a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
=======
                  className="inline-flex cursor-pointer items-center rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-[#16D9FF]/45 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16D9FF]"
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
                >
                  Continue to site
                </button>
              ) : null}
            </div>
          </div>
        ) : (
<<<<<<< HEAD
          <div className="mt-5 flex flex-col items-center gap-3 sm:mt-6">
            <p className="cf-preloader-copy flex items-center gap-2.5 text-xs font-medium tracking-wide text-[#0f172a] sm:text-sm">
              <GoldenGear />
              <span>
                Preparing your{' '}
                <span className="bg-gradient-to-r from-[#06b6d4] via-[#2563eb] to-[#7c3aed] bg-clip-text font-semibold text-transparent">
                  campus experience
                </span>
                ...
              </span>
            </p>

            {/* Controlled 5-second 0% -> 100% progress bar + percentage readout */}
            <div className="cf-preloader-progress-wrap flex w-60 flex-col gap-1.5 sm:w-72">
              <div
                className="relative h-2 w-full overflow-hidden rounded-full border border-slate-200 bg-[#F7F8FC] shadow-inner"
                role="progressbar"
                aria-label="Preparing your campus experience"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={displayPercent}
                aria-valuetext={`${displayPercent}%`}
              >
                <div
                  className="cf-preloader-progress-fill h-full rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[0.7rem] font-medium text-slate-500">
                <span>Loading smart campus portal</span>
                <span className="font-semibold tabular-nums text-[#0f172a]">
                  {displayPercent}%
                </span>
              </div>
=======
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
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
