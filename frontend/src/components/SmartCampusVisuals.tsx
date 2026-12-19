import { useId, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CheckCircle2, Wrench } from 'lucide-react'

/* =====================================================================
   Section 2: Panoramic 3D Smart-Campus Architectural Diorama
   ===================================================================== */

export function CinematicHeroCampusDiorama({ ready = true }: { ready?: boolean }) {
  const uid = useId().replace(/:/g, '')
  const stageRef = useRef<HTMLDivElement | null>(null)

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2
    el.style.setProperty('--cf-mx', nx.toFixed(3))
    el.style.setProperty('--cf-my', ny.toFixed(3))
  }

  const handlePointerLeave = () => {
    const el = stageRef.current
    if (!el) return
    el.style.setProperty('--cf-mx', '0')
    el.style.setProperty('--cf-my', '0')
  }

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ '--cf-mx': '0', '--cf-my': '0' } as CSSProperties}
      className={`${ready ? 'cf-hero-enter-dashboard' : 'opacity-0'} relative mx-auto mt-10 w-full max-w-5xl select-none`}
    >
      {/* Subtle cyan, electric-blue & violet ambient illumination over dark navy */}
      <div
        className="pointer-events-none absolute -inset-4 -z-10 rounded-[2.5rem] bg-[radial-gradient(ellipse_at_50%_45%,rgba(6,182,212,0.16),rgba(37,99,235,0.22)_46%,rgba(139,92,246,0.12)_72%,transparent_88%)] blur-2xl"
        aria-hidden="true"
      />

      <div className="relative overflow-hidden rounded-[2rem] border border-white/12 bg-[#172554]/40 p-4 shadow-[0_28px_72px_-28px_rgba(0,0,0,0.65),0_12px_34px_-18px_rgba(6,182,212,0.18),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl sm:p-6 md:p-8">
        {/* Technical editorial frame header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 text-[0.68rem] font-semibold tracking-[0.18em] text-[#94A3B8] uppercase">
          <div className="flex items-center gap-2 text-[#FFFFFF]">
            <span className="size-2 rounded-full bg-[#06B6D4] shadow-[0_0_8px_#06B6D4]" />
            <span>SMART CAMPUS ARCHITECTURE · 3D VIEW</span>
          </div>
          <div className="hidden items-center gap-4 sm:flex">
            <span>ZONE A · ACADEMIC BLOCK</span>
            <span className="text-[#67E8F9]">SYS // ONLINE</span>
          </div>
        </div>

        {/* Main Isometric Campus SVG with parallax + gears + equipment + holographic ring */}
        <div
          className="cf-parallax-stage relative mx-auto max-w-4xl"
          style={{ '--cf-depth': '8px' } as CSSProperties}
        >
          <svg
            viewBox="0 0 880 390"
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label="3D Smart Campus diorama featuring modern academic building, floating maintenance gears, classroom equipment, and holographic interface rings"
          >
            <defs>
              <linearGradient id={`${uid}-deck`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1E293B" />
                <stop offset="65%" stopColor="#172554" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
              <linearGradient id={`${uid}-roof`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="70%" stopColor="#1E293B" />
                <stop offset="100%" stopColor="#172554" />
              </linearGradient>
              <linearGradient id={`${uid}-facade-l`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1E293B" />
                <stop offset="100%" stopColor="#172554" />
              </linearGradient>
              <linearGradient id={`${uid}-facade-r`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#172554" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
              <linearGradient id={`${uid}-panel-front`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="55%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#172554" />
              </linearGradient>
              <linearGradient id={`${uid}-panel-side`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="60%" stopColor="#172554" />
                <stop offset="100%" stopColor="#8B5CF6" />
              </linearGradient>
              <linearGradient id={`${uid}-glass-cyan`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.88" />
                <stop offset="55%" stopColor="#3B82F6" stopOpacity="0.76" />
                <stop offset="100%" stopColor="#172554" stopOpacity="0.92" />
              </linearGradient>
              <linearGradient id={`${uid}-glass-ice`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.76" />
                <stop offset="55%" stopColor="#2563EB" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.65" />
              </linearGradient>
              <linearGradient id={`${uid}-glass-reflect`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#CBD5E1" stopOpacity="0.38" />
                <stop offset="55%" stopColor="#06B6D4" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FCD34D" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
              <radialGradient id={`${uid}-gold-glow`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.35" />
                <stop offset="70%" stopColor="#FCD34D" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </radialGradient>
              <filter id={`${uid}-drop`} x="-15%" y="-15%" width="130%" height="130%">
                <feDropShadow dx="0" dy="12" stdDeviation="13" floodColor="#000000" floodOpacity="0.45" />
              </filter>
            </defs>

            {/* Subtle cyan & blue ambient floor illumination */}
            <ellipse cx="440" cy="312" rx="340" ry="52" fill="#06B6D4" opacity="0.12" />
            <ellipse cx="440" cy="314" rx="260" ry="38" fill="#2563EB" opacity="0.18" />

            {/* Dark navy isometric ground platform with soft blue-grey metallic edges */}
            <g filter={`url(#${uid}-drop)`}>
              <polygon
                points="440,180 730,272 440,362 150,272"
                fill={`url(#${uid}-deck)`}
                stroke="#94A3B8"
                strokeOpacity="0.55"
                strokeWidth="1.4"
              />
              <polygon points="150,272 440,362 440,374 150,284" fill="#172554" stroke="#94A3B8" strokeOpacity="0.4" strokeWidth="1.1" />
              <polygon points="440,362 730,272 730,284 440,374" fill="#0F172A" stroke="#94A3B8" strokeOpacity="0.35" strokeWidth="1.1" />
            </g>

            {/* Minimal technical blueprint grid details on campus ground */}
            <g stroke="#3B82F6" strokeOpacity="0.24" strokeWidth="1">
              <line x1="245" y1="242" x2="535" y2="332" />
              <line x1="340" y1="212" x2="630" y2="302" />
              <line x1="535" y1="212" x2="245" y2="302" />
              <line x1="630" y1="242" x2="340" y2="332" />
            </g>

            {/* Left Classroom Wing (White structure + cyan/blue windows + royal blue side panel) */}
            <g>
              <polygon points="210,186 330,132 330,236 210,274" fill={`url(#${uid}-facade-l)`} stroke="#CBD5E1" strokeWidth="1.4" />
              <polygon points="330,132 410,164 410,268 330,236" fill={`url(#${uid}-facade-r)`} stroke="#CBD5E1" strokeWidth="1.4" />
              <polygon points="210,186 330,132 410,164 290,218" fill={`url(#${uid}-roof)`} stroke="#CBD5E1" strokeWidth="1.4" />
              {/* Royal blue architectural side accent strip */}
              <polygon points="336,144 398,169 398,184 336,159" fill="#4338CA" opacity="0.88" />
              {/* Cyan & electric blue window panels with crisp reflections */}
              <polygon points="232,196 312,160 312,216 232,250" fill={`url(#${uid}-glass-cyan)`} stroke="#CBD5E1" strokeWidth="1.1" />
              <polygon points="238,194 274,178 262,237 232,250" fill={`url(#${uid}-glass-reflect)`} />
              <line x1="258" y1="184" x2="258" y2="239" stroke="#FFFFFF" strokeOpacity="0.82" strokeWidth="1.4" />
              <line x1="286" y1="172" x2="286" y2="227" stroke="#DCEBFF" strokeOpacity="0.85" strokeWidth="1.4" />
              <line x1="216" y1="189" x2="324" y2="140" stroke="#06B6D4" strokeOpacity="0.7" strokeWidth="1.5" />
            </g>

            {/* Central Smart Academic Tower (White walls + electric/royal blue panels + cyan/ice glass + purple highlights + gold detail) */}
            <g filter={`url(#${uid}-drop)`}>
              <polygon points="330,118 440,68 440,264 330,308" fill={`url(#${uid}-facade-l)`} stroke="#CBD5E1" strokeWidth="1.5" />
              <polygon points="440,68 550,118 550,308 440,264" fill={`url(#${uid}-facade-r)`} stroke="#CBD5E1" strokeWidth="1.5" />
              <polygon points="330,118 440,68 550,118 440,168" fill={`url(#${uid}-roof)`} stroke="#CBD5E1" strokeWidth="1.5" />

              {/* Restrained violet structural roofline highlight & central electric-blue ridge accent */}
              <polyline points="330,118 440,68 550,118" fill="none" stroke="#8B5CF6" strokeOpacity="0.78" strokeWidth="1.8" />
              <polygon points="424,96 440,89 456,96 440,103" fill="#2563EB" opacity="0.35" stroke="#CBD5E1" strokeWidth="0.9" />
              <circle cx="440" cy="96" r="3" fill="#F59E0B" />

              {/* Electric blue & cyan front curtain glass + royal blue & ice blue side glass bands */}
              {[0, 1, 2].map((floor) => {
                const dy = floor * 48
                return (
                  <g key={floor}>
                    <polygon
                      points={`350,${134 + dy} 426,${100 + dy} 426,${130 + dy} 350,${164 + dy}`}
                      fill={`url(#${uid}-glass-cyan)`}
                      stroke="#CBD5E1"
                      strokeWidth="1"
                    />
                    <polygon
                      points={`354,${132 + dy} 388,${117 + dy} 376,${152 + dy} 350,${164 + dy}`}
                      fill={`url(#${uid}-glass-reflect)`}
                    />
                    <polygon
                      points={`454,${100 + dy} 530,${134 + dy} 530,${164 + dy} 454,${130 + dy}`}
                      fill={`url(#${uid}-glass-ice)`}
                      stroke="#CBD5E1"
                      strokeWidth="1"
                    />
                    <polygon
                      points={`456,${101 + dy} 488,${115 + dy} 478,${140 + dy} 454,${130 + dy}`}
                      fill="#DCEBFF"
                      opacity="0.45"
                    />
                  </g>
                )
              })}

              {/* Front electric blue architectural fin & side royal blue architectural panel */}
              <polygon points="334,124 343,120 343,298 334,302" fill="#2563EB" opacity="0.88" />
              <polygon points="537,120 546,124 546,302 537,298" fill="#4338CA" opacity="0.85" />

              {/* Main entrance canopy & glazed lobby with gold trim */}
              <polygon points="408,266 440,252 472,266 440,280" fill={`url(#${uid}-panel-front)`} stroke="#CBD5E1" strokeWidth="1.2" />
              <polygon points="416,286 440,275 464,286 464,312 440,322 416,312" fill={`url(#${uid}-panel-side)`} stroke="#CBD5E1" strokeWidth="1.2" />
              <line x1="440" y1="275" x2="440" y2="322" stroke="#DCEBFF" strokeWidth="1.3" />
              <line x1="418" y1="284" x2="440" y2="274" stroke="#F4B942" strokeWidth="1.8" strokeLinecap="round" />
            </g>

            {/* Right Auditorium / Lab Pavilion (White structure + royal-blue glass + purple highlights) */}
            <g>
              <polygon points="510,164 590,132 590,236 510,268" fill={`url(#${uid}-facade-l)`} stroke="#CBD5E1" strokeWidth="1.4" />
              <polygon points="590,132 690,178 690,264 590,236" fill={`url(#${uid}-facade-r)`} stroke="#CBD5E1" strokeWidth="1.4" />
              <polygon points="510,164 590,132 690,178 610,210" fill={`url(#${uid}-roof)`} stroke="#CBD5E1" strokeWidth="1.4" />
              {/* Royal-blue skylight + royal-blue/purple-highlighted glass display surface */}
              <polygon points="560,164 592,150 638,172 606,186" fill={`url(#${uid}-glass-ice)`} stroke="#CBD5E1" strokeWidth="1.1" />
              <polygon points="608,178 670,206 670,240 608,212" fill={`url(#${uid}-panel-side)`} stroke="#CBD5E1" strokeWidth="1.2" />
              <polygon points="612,180 644,194 636,224 608,212" fill={`url(#${uid}-glass-reflect)`} />
              <line x1="618" y1="194" x2="658" y2="212" stroke="#06B6D4" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="618" y1="204" x2="646" y2="217" stroke="#F4B942" strokeWidth="1.6" strokeLinecap="round" />
              <polyline points="590,132 690,178" fill="none" stroke="#8B5CF6" strokeOpacity="0.7" strokeWidth="1.6" />
            </g>

            {/* Floating Holographic Interface Ring above Academic Tower */}
            <g className="cf-hero-orbit" style={{ transformOrigin: '440px 58px' }}>
              <ellipse
                cx="440"
                cy="58"
                rx="88"
                ry="24"
                fill="none"
                stroke="#2563EB"
                strokeWidth="1.6"
                strokeDasharray="6 6"
                opacity="0.72"
              />
              <ellipse
                cx="440"
                cy="58"
                rx="62"
                ry="16"
                fill="none"
                stroke="#4338CA"
                strokeWidth="1.4"
                opacity="0.7"
              />
              <circle cx="352" cy="58" r="4.5" fill="#06B6D4" stroke="#3B82F6" strokeWidth="1.2" />
              <circle cx="528" cy="58" r="4.5" fill="#F59E0B" stroke="#CBD5E1" strokeWidth="1" />
            </g>

            {/* Floating Metallic Golden Maintenance Gear (Top Left) */}
            <g transform="translate(154, 108)">
              <circle cx="0" cy="0" r="34" fill={`url(#${uid}-gold-glow)`} />
              <g className="cf-hero-float">
                <g className="cf-gear-spin-slow">
                  <circle cx="0" cy="0" r="18" fill={`url(#${uid}-gold)`} stroke="#CBD5E1" strokeWidth="1.4" />
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                    <rect
                      key={deg}
                      x="-3"
                      y="-24"
                      width="6"
                      height="8"
                      rx="1.5"
                      fill={`url(#${uid}-gold)`}
                      transform={`rotate(${deg})`}
                    />
                  ))}
                  <circle cx="0" cy="0" r="7" fill="#172554" stroke="#F59E0B" strokeWidth="1.4" />
                </g>
              </g>
            </g>

            {/* Floating Classroom Projector & Beam (Top Right) */}
            <g transform="translate(716, 106)">
              <g className="cf-hero-float-badge">
                <circle cx="0" cy="0" r="29" fill="#4338CA" opacity="0.14" />
                <polygon points="-14,4 -54,-10 -54,18" fill="#06B6D4" opacity="0.34" />
                <rect x="-22" y="-12" width="44" height="24" rx="7" fill="#2563EB" stroke="#CBD5E1" strokeWidth="1.5" />
                <circle cx="-8" cy="0" r="6" fill="#06B6D4" stroke="#FFFFFF" strokeWidth="1.5" />
                <circle cx="10" cy="-3" r="2.3" fill="#F4B942" />
              </g>
            </g>

            {/* Floating Mini Desk Equipment Callout (Bottom Left) */}
            <g transform="translate(148, 220)">
              <g className="cf-hero-float-badge">
                <circle cx="22" cy="4" r="26" fill="#2563EB" opacity="0.16" />
                <polygon points="0,0 26,-11 46,-2 20,9" fill="#1E293B" stroke="#3B82F6" strokeWidth="1.4" />
                <line x1="4" y1="4" x2="4" y2="18" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
                <line x1="20" y1="9" x2="20" y2="23" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
                <line x1="42" y1="0" x2="42" y2="14" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
              </g>
            </g>

            {/* Floating Cyan Light Bulb Icon (Bottom Right) */}
            <g transform="translate(734, 212)">
              <g className="cf-hero-float">
                <circle cx="0" cy="0" r="24" fill="#4338CA" opacity="0.12" />
                <circle cx="0" cy="-4" r="11" fill="#06B6D4" stroke="#2563EB" strokeWidth="1.5" />
                <circle cx="-3" cy="-7" r="3" fill="#FFFFFF" opacity="0.92" />
                <rect x="-5" y="8" width="10" height="5" rx="2" fill="#4338CA" />
              </g>
            </g>
          </svg>

          {/* Subtle Floating Glass Status Chips (Illustrative architecture badges) */}
          <div
            className="cf-parallax-stage pointer-events-none absolute top-4 left-2 hidden rounded-2xl border border-white/15 bg-[#1E293B]/90 px-3.5 py-2 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.5)] backdrop-blur-xl md:block"
            style={{ '--cf-depth': '-10px' } as CSSProperties}
          >
            <p className="flex items-center gap-2 text-[0.7rem] font-semibold text-[#FFFFFF]">
              <span className="flex size-5 items-center justify-center rounded-lg bg-[#2563EB]/25 text-[#60A5FA]">
                <Wrench className="size-3" />
              </span>
              Classroom Issue Intake
            </p>
          </div>

          <div
            className="cf-parallax-stage pointer-events-none absolute right-2 bottom-6 hidden rounded-2xl border border-[#06B6D4]/30 bg-[#1E293B]/90 px-3.5 py-2 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.5)] backdrop-blur-xl md:block"
            style={{ '--cf-depth': '12px' } as CSSProperties}
          >
            <p className="flex items-center gap-2 text-[0.7rem] font-semibold text-[#FFFFFF]">
              <span className="flex size-5 items-center justify-center rounded-lg bg-[#06B6D4]/25 text-[#67E8F9]">
                <CheckCircle2 className="size-3" />
              </span>
              Verified Student Confirmation
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

/* =====================================================================
   Section 5: Interactive Smart Campus Scene with Technical Markers
   ===================================================================== */

const CAMPUS_MARKERS = [
  {
    id: 'classroom',
    title: 'Classroom Environment',
    tag: 'NODE 01 · ROOM A-204',
    summary:
      'Room-specific issue capture with photo evidence, block identification, and live ticket status history.',
    dotColor: '#2563EB',
    cx: 162,
    cy: 152,
    cardX: 38,
    cardY: 56,
  },
  {
    id: 'electrical',
    title: 'Electrical Maintenance',
    tag: 'NODE 02 · POWER & HVAC',
    summary:
      'Faulty LED fixtures, ceiling fans, smart switches, and classroom split AC units routed directly to electrical staff.',
    dotColor: '#F4B942',
    cx: 320,
    cy: 86,
    cardX: 388,
    cardY: 46,
  },
  {
    id: 'furniture',
    title: 'Classroom Furniture',
    tag: 'NODE 03 · BENCH & DESK',
    summary:
      'Broken student desks, benches, chairs, and hinges logged cleanly for carpentry and facility repair teams.',
    dotColor: '#06B6D4',
    cx: 268,
    cy: 242,
    cardX: 36,
    cardY: 262,
  },
  {
    id: 'projector',
    title: 'Projector Equipment',
    tag: 'NODE 04 · AV SYSTEM',
    summary:
      'Presentation projectors, smart boards, display lamps, and HDMI cabling tracked to restore lectures fast.',
    dotColor: '#4338CA',
    cx: 294,
    cy: 132,
    cardX: 394,
    cardY: 248,
  },
] as const

export function InteractiveCampusAnnotationsScene() {
  const uid = useId().replace(/:/g, '')
  const [activeId, setActiveId] = useState<string>('electrical')
  const activeMarker =
    CAMPUS_MARKERS.find((m) => m.id === activeId) ?? CAMPUS_MARKERS[0]

  return (
    <div className="relative mx-auto w-full max-w-[640px] select-none">
      <div
        className="pointer-events-none absolute -inset-4 -z-10 rounded-[2rem] bg-[radial-gradient(circle_at_50%_45%,rgba(6,182,212,0.18)_0%,rgba(37,99,235,0.12)_50%,transparent_82%)] blur-2xl"
        aria-hidden="true"
      />

      <div className="cf-scroll-parallax rounded-3xl border border-[#2563EB]/15 bg-[#FFFFFF]/92 p-4 shadow-[0_24px_60px_-24px_rgba(23,37,84,0.18)] backdrop-blur-xl sm:p-6">
        {/* Marker selector pills */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
          <span className="text-[0.68rem] font-semibold tracking-[0.16em] text-[#64748B] uppercase">
            HOVER OR SELECT A MARKER
          </span>
          <div className="flex flex-wrap gap-1.5">
            {CAMPUS_MARKERS.map((marker) => {
              const selected = marker.id === activeMarker.id
              return (
                <button
                  key={marker.id}
                  type="button"
                  onMouseEnter={() => setActiveId(marker.id)}
                  onFocus={() => setActiveId(marker.id)}
                  onClick={() => setActiveId(marker.id)}
                  className={`rounded-full px-2.5 py-1 text-[0.68rem] font-semibold transition-all ${
                    selected
                      ? 'bg-[#2563EB] text-white shadow-xs'
                      : 'bg-[#EFF6FF] text-[#172554] hover:bg-[#DBEAFE]'
                  }`}
                >
                  {marker.title.split(' ')[0]}
                </button>
              )
            })}
          </div>
        </div>

        {/* Isometric classroom with SVG connecting annotation lines */}
        <svg
          viewBox="0 0 540 330"
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label="Interactive smart campus classroom illustration showing maintenance checkpoints"
        >
          <defs>
            <linearGradient id={`${uid}-floor`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#EFF6FF" />
            </linearGradient>
            <linearGradient id={`${uid}-wall-l`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#F5F9FF" />
            </linearGradient>
            <linearGradient id={`${uid}-wall-r`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F1F5F9" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
            <linearGradient id={`${uid}-board`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#06B6D4" />
              <stop offset="55%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#4338CA" />
            </linearGradient>
          </defs>

          <ellipse cx="270" cy="284" rx="185" ry="26" fill="#06B6D4" opacity="0.16" />

          {/* Isometric room */}
          <polygon points="94,128 270,48 270,170 94,250" fill={`url(#${uid}-wall-l)`} stroke="#CBD5E1" strokeWidth="1.4" />
          <polygon points="270,48 446,128 446,250 270,170" fill={`url(#${uid}-wall-r)`} stroke="#CBD5E1" strokeWidth="1.4" />
          <polygon points="270,170 446,250 270,318 94,250" fill={`url(#${uid}-floor)`} stroke="#CBD5E1" strokeWidth="1.4" />

          {/* Smart board (electric blue + cyan glass display) */}
          <polygon points="128,128 230,82 230,144 128,190" fill={`url(#${uid}-board)`} stroke="#CBD5E1" strokeWidth="1.5" />
          <polygon points="134,132 184,110 174,168 128,190" fill="#DCEBFF" opacity="0.28" />
          <line x1="142" y1="140" x2="212" y2="108" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="142" y1="154" x2="196" y2="130" stroke="#DCEBFF" strokeWidth="2" strokeLinecap="round" />

          {/* Projector + cyan light beam */}
          <polygon points="294,104 128,128 230,144" fill="#06B6D4" opacity="0.28" />
          <rect x="278" y="92" width="34" height="16" rx="5" fill="#2563EB" stroke="#CBD5E1" strokeWidth="1.3" />

          {/* Ceiling light fixture */}
          <polygon points="290,72 348,98 348,105 290,79" fill="#FEF08A" stroke="#F4B942" strokeWidth="1.2" />

          {/* Classroom desks */}
          {[
            { x: 196, y: 214 },
            { x: 256, y: 238 },
            { x: 266, y: 192 },
          ].map((desk, i) => (
            <g key={i} transform={`translate(${desk.x}, ${desk.y})`}>
              <polygon points="0,0 32,-14 54,-4 22,10" fill="#DCEBFF" stroke="#2563EB" strokeWidth="1.2" />
              <line x1="4" y1="6" x2="4" y2="20" stroke="#4338CA" strokeWidth="1.6" />
              <line x1="20" y1="13" x2="20" y2="27" stroke="#4338CA" strokeWidth="1.6" />
              <line x1="50" y1="0" x2="50" y2="14" stroke="#4338CA" strokeWidth="1.6" />
            </g>
          ))}

          {/* Technical geometric connecting annotation lines + markers */}
          {CAMPUS_MARKERS.map((marker) => {
            const active = marker.id === activeMarker.id
            return (
              <g
                key={marker.id}
                className="cursor-pointer"
                onMouseEnter={() => setActiveId(marker.id)}
                onClick={() => setActiveId(marker.id)}
              >
                <polyline
                  points={`${marker.cx},${marker.cy} ${(marker.cx + marker.cardX) / 2},${marker.cardY} ${marker.cardX},${marker.cardY}`}
                  fill="none"
                  stroke={marker.dotColor}
                  strokeWidth={active ? '2' : '1.1'}
                  strokeDasharray={active ? 'none' : '3 3'}
                  opacity={active ? 0.95 : 0.45}
                />
                <circle
                  cx={marker.cx}
                  cy={marker.cy}
                  r={active ? 16 : 11}
                  fill={marker.dotColor}
                  opacity={active ? 0.2 : 0.12}
                />
                <circle
                  cx={marker.cx}
                  cy={marker.cy}
                  r={active ? 8 : 6}
                  fill={marker.dotColor}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <circle
                  cx={marker.cardX}
                  cy={marker.cardY}
                  r="4"
                  fill={active ? marker.dotColor : '#CBD5E1'}
                />
              </g>
            )
          })}
        </svg>

        {/* Active annotation readout card */}
        <div className="mt-3 flex flex-col justify-between gap-3 rounded-2xl border border-[#2563EB]/15 bg-[#EFF6FF]/90 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-[0.65rem] font-bold tracking-[0.18em] text-[#2563EB] uppercase">
              {activeMarker.tag}
            </p>
            <h3 className="font-heading mt-0.5 text-sm font-bold text-[#172554]">
              {activeMarker.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              {activeMarker.summary}
            </p>
          </div>
          <Link
            to="/report"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#2563EB] shadow-xs ring-1 ring-[#2563EB]/15 transition-colors hover:bg-[#2563EB] hover:text-white"
          >
            Report issue
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  )
}

/* =====================================================================
   Section 6: Large 3D Maintenance Category Visuals
   ===================================================================== */

export function CategoryIcon3D({
  kind,
}: {
  kind: 'electrical' | 'furniture' | 'projector' | 'other'
}) {
  const uid = useId().replace(/:/g, '')

  if (kind === 'electrical') {
    return (
      <svg viewBox="0 0 88 88" className="size-16" aria-hidden="true">
        <defs>
          <radialGradient id={`${uid}-bulb`} cx="45%" cy="38%" r="55%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="55%" stopColor="#F4B942" />
            <stop offset="100%" stopColor="#06B6D4" />
          </radialGradient>
        </defs>
        <circle cx="44" cy="40" r="32" fill="#06B6D4" opacity="0.14" />
        <path
          d="M44 14c-11.5 0-20.5 9-20.5 20.5 0 7.2 3.8 13.5 9.5 17V58a3 3 0 0 0 3 3h16a3 3 0 0 0 3-3v-6.5c5.7-3.5 9.5-9.8 9.5-17C64.5 23 55.5 14 44 14z"
          fill={`url(#${uid}-bulb)`}
          stroke="#172554"
          strokeOpacity="0.2"
          strokeWidth="1.6"
        />
        <rect x="35" y="61" width="18" height="5" rx="2.5" fill="#64748B" />
        <rect x="37" y="67" width="14" height="5" rx="2.5" fill="#172554" />
        <path d="M46 24l-8 12h7l-3 10 10-14h-7z" fill="#FFFFFF" />
      </svg>
    )
  }

  if (kind === 'furniture') {
    return (
      <svg viewBox="0 0 88 88" className="size-16" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-desk`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        <circle cx="44" cy="44" r="32" fill="#2563EB" opacity="0.12" />
        <polygon points="14,38 44,24 74,38 44,52" fill={`url(#${uid}-desk)`} />
        <polygon points="14,38 44,52 44,58 14,44" fill="#4338CA" />
        <polygon points="44,52 74,38 74,44 44,58" fill="#172554" />
        <line x1="20" y1="47" x2="20" y2="70" stroke="#172554" strokeWidth="3" strokeLinecap="round" />
        <line x1="44" y1="58" x2="44" y2="76" stroke="#172554" strokeWidth="3" strokeLinecap="round" />
        <line x1="68" y1="47" x2="68" y2="70" stroke="#172554" strokeWidth="3" strokeLinecap="round" />
      </svg>
    )
  }

  if (kind === 'projector') {
    return (
      <svg viewBox="0 0 88 88" className="size-16" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-proj`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4338CA" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        <circle cx="44" cy="44" r="32" fill="#4338CA" opacity="0.12" />
        <polygon points="58,44 82,26 82,62" fill="#06B6D4" opacity="0.28" />
        <rect x="12" y="29" width="50" height="30" rx="8" fill={`url(#${uid}-proj)`} />
        <circle cx="47" cy="44" r="10" fill="#06B6D4" stroke="#FFFFFF" strokeWidth="2.4" />
        <circle cx="47" cy="44" r="3.5" fill="#FFFFFF" />
        <circle cx="24" cy="39" r="2.8" fill="#F4B942" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 88 88" className="size-16" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-box`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="55%" stopColor="#F4B942" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <circle cx="44" cy="44" r="32" fill="#F4B942" opacity="0.15" />
      <path d="M33 30v-4a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v4" fill="none" stroke="#172554" strokeWidth="3" />
      <rect x="16" y="30" width="56" height="36" rx="8" fill={`url(#${uid}-box)`} />
      <rect x="16" y="42" width="56" height="5" fill="#172554" opacity="0.16" />
      <rect x="38" y="39" width="12" height="10" rx="2.5" fill="#FFFFFF" />
    </svg>
  )
}

/* =====================================================================
   Section 7: 3D Portal Illustrations
   ===================================================================== */

export function PortalIllustration3D({
  role,
}: {
  role: 'student' | 'staff' | 'admin'
}) {
  const uid = useId().replace(/:/g, '')

  if (role === 'student') {
    return (
      <svg viewBox="0 0 72 72" className="size-14" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-st`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        <rect x="14" y="10" width="44" height="52" rx="10" fill={`url(#${uid}-st)`} />
        <rect x="20" y="18" width="32" height="22" rx="4" fill="#FFFFFF" opacity="0.94" />
        <rect x="24" y="24" width="18" height="3.5" rx="1.7" fill="#2563EB" />
        <rect x="24" y="31" width="24" height="3" rx="1.5" fill="#94A3B8" />
        <circle cx="48" cy="50" r="6" fill="#F4B942" stroke="#FFFFFF" strokeWidth="1.8" />
      </svg>
    )
  }

  if (role === 'staff') {
    return (
      <svg viewBox="0 0 72 72" className="size-14" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-sf`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="60%" stopColor="#F4B942" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>
        <circle cx="36" cy="36" r="24" fill={`url(#${uid}-sf)`} />
        <path
          d="M44 22a9 9 0 0 0-8.4 12.2l-11 11a3.2 3.2 0 1 0 4.5 4.5l11-11A9 9 0 0 0 51 27l-5.2 5.2-3.8-3.8L47.2 23A8.8 8.8 0 0 0 44 22z"
          fill="#172554"
        />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 72 72" className="size-14" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-ad`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>
      </defs>
      <rect x="10" y="14" width="52" height="44" rx="10" fill={`url(#${uid}-ad)`} />
      <rect x="17" y="34" width="8" height="16" rx="2.5" fill="#06B6D4" />
      <rect x="30" y="26" width="8" height="24" rx="2.5" fill="#FFFFFF" />
      <rect x="43" y="20" width="8" height="30" rx="2.5" fill="#F4B942" />
    </svg>
  )
}

/* =====================================================================
   Section 12: Final CTA Miniature 3D Campus Visual
   ===================================================================== */

export function CtaCampusMiniScene() {
  const uid = useId().replace(/:/g, '')

  return (
    <div className="cf-scroll-parallax relative mx-auto w-44 sm:w-52 select-none" data-scroll-parallax="">
      <div
        className="pointer-events-none absolute -inset-4 -z-10 rounded-full bg-[#06B6D4]/25 blur-2xl"
        aria-hidden="true"
      />
      <svg viewBox="0 0 220 190" className="h-auto w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-b1`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#DBEAFE" />
          </linearGradient>
          <linearGradient id={`${uid}-b2`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        <ellipse cx="110" cy="162" rx="82" ry="16" fill="#2563EB" opacity="0.12" />
        <polygon points="110,118 176,144 110,170 44,144" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="1.4" />
        <polygon points="64,74 110,54 110,144 64,126" fill={`url(#${uid}-b1)`} stroke="#93C5FD" strokeWidth="1.4" />
        <polygon points="110,54 156,74 156,126 110,144" fill="#DBEAFE" stroke="#93C5FD" strokeWidth="1.4" />
        <polygon points="64,74 110,54 156,74 110,94" fill="#FFFFFF" stroke="#06B6D4" strokeWidth="1.5" />
        <polygon points="74,84 102,72 102,118 74,130" fill={`url(#${uid}-b2)`} opacity="0.88" />
        <polygon points="118,72 146,84 146,130 118,118" fill="#4338CA" opacity="0.72" />
        <circle cx="110" cy="34" r="14" fill="#F4B942" stroke="#FFFFFF" strokeWidth="2" />
        <circle cx="110" cy="34" r="5" fill="#FFFFFF" />
      </svg>
    </div>
  )
}
