import { useEffect, useRef, useState } from 'react'

type AnimatedNumberProps = {
  value: number
  active?: boolean
  durationMs?: number
  decimals?: number
  suffix?: string
}

/**
 * Smoothly animates a numeric statistic from 0 to `value` once `active`
 * becomes true. Respects prefers-reduced-motion and cleans up rAF on unmount.
 */
export default function AnimatedNumber({
  value,
  active = true,
  durationMs = 850,
  decimals = 0,
  suffix = '',
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(() => {
    if (typeof window === 'undefined') return value
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return value
    }
    return 0
  })

  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    if (!active) return

    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const frame = window.requestAnimationFrame(() => setDisplay(value))
      return () => window.cancelAnimationFrame(frame)
    }

    const start = performance.now()

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start)
      const progress = Math.min(1, elapsed / durationMs)
      // Ease-out cubic for natural deceleration
      const eased = 1 - (1 - progress) ** 3
      const next = value * eased

      setDisplay(progress >= 1 ? value : next)

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(tick)
      } else {
        rafRef.current = null
      }
    }

    rafRef.current = window.requestAnimationFrame(tick)

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [active, value, durationMs])

  const formatted =
    decimals > 0 ? display.toFixed(decimals) : String(Math.round(display))

  return (
    <>
      {formatted}
      {suffix}
    </>
  )
}
