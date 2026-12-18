/**
 * Animated metallic golden gear with chrome maintenance wrench accent,
 * modeled after the CampusFix gear-and-wrench emblem.
 */
export default function GoldenGearWrench({ className = '' }: { className?: string }) {
  // Build 8 evenly spaced trapezoidal gear teeth around center (60, 60).
  const teeth = Array.from({ length: 8 }, (_, index) => index * 45)

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      aria-hidden="true"
    >
      {/* Localized subtle golden glow around the gear (never spills into screen background) */}
      <div
        className="cf-gear-glow pointer-events-none absolute -inset-4 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(245,158,11,0.14) 48%, transparent 72%)',
          filter: 'blur(12px)',
        }}
      />

      {/* Rotating metallic golden gear */}
      <svg
        viewBox="0 0 120 120"
        className="cf-gear-rotate relative size-full drop-shadow-[0_6px_18px_rgba(245,158,11,0.38)]"
        fill="none"
      >
        <defs>
          <linearGradient id="cf-gold-face" x1="15" y1="12" x2="105" y2="108" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFF4BD" />
            <stop offset="28%" stopColor="#FCD34D" />
            <stop offset="62%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>

          <linearGradient id="cf-gold-bevel" x1="100" y1="16" x2="22" y2="104" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B45309" />
            <stop offset="50%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>

          <radialGradient id="cf-gold-inner" cx="42%" cy="36%" r="65%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#D97706" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#451A03" stopOpacity="0.55" />
          </radialGradient>

          <mask id="cf-gear-cutout">
            <rect width="120" height="120" fill="white" />
            <circle cx="60" cy="60" r="21" fill="black" />
          </mask>
        </defs>

        <g mask="url(#cf-gear-cutout)">
          {/* 8 beveled gear teeth */}
          {teeth.map((angle) => (
            <path
              key={angle}
              d="M52 7 L68 7 L71 21 L49 21 Z"
              fill="url(#cf-gold-face)"
              stroke="#FEF3C7"
              strokeOpacity="0.45"
              strokeWidth="0.9"
              strokeLinejoin="round"
              transform={`rotate(${angle} 60 60)`}
            />
          ))}

          {/* Outer gear ring */}
          <circle
            cx="60"
            cy="60"
            r="41"
            fill="url(#cf-gold-face)"
            stroke="url(#cf-gold-bevel)"
            strokeWidth="2.5"
          />

          {/* Recessed metallic track */}
          <circle
            cx="60"
            cy="60"
            r="31"
            fill="url(#cf-gold-inner)"
            stroke="#FEF3C7"
            strokeOpacity="0.32"
            strokeWidth="1.2"
          />

          {/* Inner hub rim */}
          <circle
            cx="60"
            cy="60"
            r="23"
            fill="none"
            stroke="url(#cf-gold-bevel)"
            strokeWidth="3"
          />
        </g>
      </svg>

      {/* Chrome / silver maintenance wrench poised diagonally across the gear */}
      <svg
        viewBox="0 0 120 120"
        className="pointer-events-none absolute inset-0 size-full drop-shadow-[0_4px_10px_rgba(5,11,46,0.75)]"
        fill="none"
      >
        <defs>
          <linearGradient id="cf-chrome-wrench" x1="28" y1="92" x2="92" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="35%" stopColor="#F8FAFC" />
            <stop offset="55%" stopColor="#CBD5E1" />
            <stop offset="82%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>

          <linearGradient id="cf-wrench-sheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Diagonal open-end wrench with recessed handle slot */}
        <g transform="rotate(45 60 60)">
          {/* Handle + open jaw silhouette */}
          <path
            d="M53.5 40 C48.5 37.5 46 32.5 46.8 27 C47.5 22 50.8 18.5 55.2 17.5 L55.2 27.5 L60 30.2 L64.8 27.5 L64.8 17.5 C69.2 18.5 72.5 22 73.2 27 C74 32.5 71.5 37.5 66.5 40 L65.4 89 C65.4 95 62.9 98.5 60 98.5 C57.1 98.5 54.6 95 54.6 89 Z"
            fill="url(#cf-chrome-wrench)"
            stroke="#475569"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Handle grip groove */}
          <rect
            x="58.2"
            y="47"
            width="3.6"
            height="37"
            rx="1.8"
            fill="#475569"
            fillOpacity="0.45"
          />
          {/* Bottom eyelet */}
          <circle cx="60" cy="91.5" r="2.2" fill="#334155" fillOpacity="0.65" />
        </g>
      </svg>

      {/* Subtle diagonal metallic shine sweep */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
        <div
          className="cf-gear-sheen h-full w-1/2"
          style={{
            background:
              'linear-gradient(105deg, transparent 20%, rgba(255,250,220,0.42) 50%, transparent 80%)',
          }}
        />
      </div>
    </div>
  )
}
