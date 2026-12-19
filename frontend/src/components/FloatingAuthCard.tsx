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
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-x-clip bg-[#F8F8FF] px-4 py-10 text-[#172554] sm:px-6">
      {/* Soft lavender & restrained indigo-violet ambient lighting */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 65% 50% at 50% 42%, #EDE9FE 0%, rgba(237,233,254,0.45) 45%, transparent 78%), radial-gradient(ellipse 45% 40% at 20% 20%, rgba(124,58,237,0.08) 0%, transparent 70%), radial-gradient(ellipse 45% 40% at 82% 82%, rgba(67,56,202,0.08) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed top-1/2 left-1/2 -z-10 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#EDE9FE]/80 blur-3xl"
        aria-hidden="true"
      />

      <div className="w-full max-w-[440px]">
        <div className="mb-5 flex justify-center sm:justify-start">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[#64748B] transition-colors hover:bg-white/75 hover:text-[#172554] focus-visible:ring-2 focus-visible:ring-[#7C3AED]/40 focus-visible:outline-none"
          >
            <ArrowLeft className="size-3.5" />
            Back to home
          </Link>
        </div>

        {/* Floating Premium Card */}
        <div className="animate-in fade-in-0 slide-in-from-bottom-3 rounded-[24px] border border-[#E8E5F5] bg-[#FFFFFF] p-6 shadow-[0_24px_64px_-24px_rgba(67,56,202,0.16),0_8px_24px_-12px_rgba(124,58,237,0.10)] duration-500 motion-reduce:animate-none sm:p-8 md:p-10">
          <div className="flex flex-col items-start">
            <Brand subtitle={portalLabel} />

            <h1 className="mt-7 text-2xl font-semibold tracking-tight text-[#172554] sm:text-[1.65rem]">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
              {description}
            </p>
          </div>

          <div className="mt-7">{children}</div>

          {footer ? (
            <div className="mt-7 border-t border-[#E8E5F5] pt-5 text-center text-xs text-[#64748B]">
              {footer}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
