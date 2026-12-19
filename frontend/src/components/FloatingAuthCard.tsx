import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import Brand from '@/components/Brand'

type FloatingAuthCardProps = {
  portalLabel: string
  title: string
  description: string
  children: ReactNode
  footer?: ReactNode
}

export default function FloatingAuthCard({
  portalLabel,
  title,
  description,
  children,
  footer,
}: FloatingAuthCardProps) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-x-clip bg-[#10182D] px-4 py-10 text-[#F8FAFC] sm:px-6">
      {/* Subtle cyan & violet ambient lighting matching the homepage */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 55% 45% at 50% 42%, rgba(34,211,238,0.10) 0%, rgba(139,92,246,0.08) 45%, transparent 78%), radial-gradient(ellipse 40% 35% at 18% 22%, rgba(37,99,235,0.12) 0%, transparent 70%), radial-gradient(ellipse 40% 35% at 82% 80%, rgba(139,92,246,0.12) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed top-1/2 left-1/2 -z-10 h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#22D3EE]/8 blur-3xl"
        aria-hidden="true"
      />

      <div className="w-full max-w-[440px]">
        <div className="mb-5 flex justify-center sm:justify-start">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[#A7B4CA] transition-colors hover:bg-[#1C2942] hover:text-[#F8FAFC] focus-visible:ring-2 focus-visible:ring-[#22D3EE]/40 focus-visible:outline-none"
          >
            <ArrowLeft className="size-3.5" />
            Back to home
          </Link>
        </div>

        {/* Floating Premium Card */}
        <div className="animate-in fade-in-0 slide-in-from-bottom-3 rounded-[24px] border border-[#34445F] bg-[#1C2942] p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.6),0_0_32px_-12px_rgba(34,211,238,0.18)] duration-500 motion-reduce:animate-none sm:p-8 md:p-10">
          <div className="flex flex-col items-start">
            <Brand tone="dark" subtitle={portalLabel} />

            <h1 className="mt-7 text-2xl font-semibold tracking-tight text-[#F8FAFC] sm:text-[1.65rem]">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
              {description}
            </p>
          </div>

          <div className="mt-7">{children}</div>

          {footer ? (
            <div className="mt-7 border-t border-[#34445F] pt-5 text-center text-xs text-[#A7B4CA]">
              {footer}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
