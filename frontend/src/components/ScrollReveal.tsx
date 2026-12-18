import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ElementType, ReactNode } from 'react'
import { cn } from '@/lib/utils'

type RevealOptions = {
  threshold?: number
  rootMargin?: string
}

const RevealGroupContext = createContext<boolean | null>(null)

function useInViewOnce<T extends HTMLElement = HTMLDivElement>(
  options?: RevealOptions,
) {
  const ref = useRef<T | null>(null)
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true
    if (!('IntersectionObserver' in window)) return true
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    if (visible) return
    const node = ref.current
    if (!node) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      {
        threshold: options?.threshold ?? 0.08,
        rootMargin: options?.rootMargin ?? '0px 0px -32px 0px',
      },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [visible, options?.threshold, options?.rootMargin])

  return { ref, visible }
}

type RevealVariant = 'up' | 'text' | '3d-card' | '3d-step' | 'benefit'

const variantClass: Record<RevealVariant, string> = {
  up: 'cf-reveal-up',
  text: 'cf-reveal-text',
  '3d-card': 'cf-reveal-3d-card',
  '3d-step': 'cf-reveal-3d-step',
  benefit: 'cf-reveal-benefit',
}

type RevealGroupProps = {
  children: ReactNode
  as?: 'div' | 'ol'
  threshold?: number
  rootMargin?: string
  className?: string
}

export function RevealGroup({
  children,
  as = 'div',
  threshold = 0.08,
  rootMargin,
  className,
}: RevealGroupProps) {
  const { ref, visible } = useInViewOnce<HTMLDivElement>({
    threshold,
    rootMargin,
  })
  const Tag = as as ElementType

  return (
    <RevealGroupContext.Provider value={visible}>
      <Tag ref={ref} className={className}>
        {children}
      </Tag>
    </RevealGroupContext.Provider>
  )
}

export function RevealLine({ className }: { className?: string }) {
  const groupVisible = useContext(RevealGroupContext)
  const visible = groupVisible ?? true

  return (
    <span
      data-visible={visible ? 'true' : 'false'}
      className={cn('cf-reveal-line', className)}
      aria-hidden="true"
    />
  )
}

type ScrollRevealProps = {
  children: ReactNode
  as?: 'div' | 'li' | 'p' | 'h2' | 'h3' | 'footer'
  variant?: RevealVariant
  delayMs?: number
  threshold?: number
  rootMargin?: string
  className?: string
  grouped?: boolean
}

export default function ScrollReveal({
  children,
  as = 'div',
  variant = 'up',
  delayMs = 0,
  threshold,
  rootMargin,
  className,
  grouped = false,
}: ScrollRevealProps) {
  const groupVisible = useContext(RevealGroupContext)
  const own = useInViewOnce<HTMLDivElement>({ threshold, rootMargin })
  const isVisible =
    grouped && groupVisible !== null ? groupVisible : own.visible
  const Tag = as as ElementType

  return (
    <Tag
      ref={grouped ? undefined : own.ref}
      data-visible={isVisible ? 'true' : 'false'}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={cn(variantClass[variant], className)}
    >
      {children}
    </Tag>
  )
}
