import type { ReactNode } from 'react'
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import Brand from '@/components/Brand'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from '@/components/ui/card'

type AuthLayoutProps = {
  title: string
  description: string
  eyebrow?: string
  variant?: 'default' | 'staff'
  children: ReactNode
  footer?: ReactNode
}

const highlights = [
  'Report issues with photos, location, and priority',
  'Track every ticket from assignment to resolution',
  'Give maintenance teams one shared source of truth',
]

const brandStats = [
  { value: '92%', label: 'Resolved on time' },
  { value: '1.8h', label: 'Avg. first response' },
  { value: '24/7', label: 'Reporting window' },
]

export default function AuthLayout({
  title,
  description,
  eyebrow,
  variant = 'default',
  children,
  footer,
}: AuthLayoutProps) {
  const isStaff = variant === 'staff'

  return (
    <div className="cf-ambient-bg grid min-h-dvh overflow-hidden bg-white lg:grid-cols-[1.05fr_1fr]">
      <aside
        className={`relative hidden overflow-x-hidden overflow-y-auto border-r border-slate-200/80 p-8 text-[#0f172a] lg:flex lg:h-dvh lg:flex-col xl:p-10 ${
          isStaff ? 'bg-[#F4F7FF]' : 'bg-[#F7F8FC]'
        }`}
        style={
          isStaff
            ? {
                backgroundImage:
                  'radial-gradient(ellipse 75% 60% at 8% 8%, #DDF7FF 0%, transparent 62%), radial-gradient(ellipse 70% 60% at 50% 48%, #EAF2FF 0%, transparent 68%), radial-gradient(ellipse 75% 60% at 92% 92%, #EDE7FF 0%, transparent 64%), linear-gradient(135deg, #DDF7FF 0%, #EAF2FF 48%, #EDE7FF 100%)',
              }
            : undefined
        }
      >
        {/* Soft cyan & lavender ambient gradients over light surface. */}
        <div
          className={
            isStaff
              ? 'pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_10%_8%,rgba(22,217,255,0.18)_0%,transparent_60%),radial-gradient(ellipse_70%_55%_at_90%_90%,rgba(167,139,250,0.22)_0%,transparent_62%)]'
              : 'pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_12%_8%,rgba(22,217,255,0.12)_0%,transparent_60%),radial-gradient(ellipse_70%_55%_at_90%_90%,rgba(167,139,250,0.14)_0%,transparent_60%)]'
          }
          aria-hidden="true"
        />
        <div className="bg-grid absolute inset-0 opacity-35" aria-hidden="true" />
        <div
          className={
            isStaff
              ? 'absolute -top-24 -left-24 size-[26rem] rounded-full bg-[#7CE8FF]/30 blur-3xl'
              : 'absolute -top-24 -left-24 size-96 rounded-full bg-cyan-300/20 blur-3xl'
          }
          aria-hidden="true"
        />
        <div
          className={
            isStaff
              ? 'absolute -right-28 -bottom-20 size-[28rem] rounded-full bg-[#C4B5FD]/32 blur-3xl'
              : 'absolute -right-28 -bottom-20 size-[26rem] rounded-full bg-violet-300/20 blur-3xl'
          }
          aria-hidden="true"
        />
        {isStaff ? (
          <div
            className="pointer-events-none absolute top-1/3 right-6 size-48 rounded-full bg-[#93C5FD]/25 blur-2xl"
            aria-hidden="true"
          />
        ) : null}
        <div
          className="absolute top-1/3 right-10 size-40 rounded-full border border-cyan-500/20"
          aria-hidden="true"
        />
        <div
          className="absolute top-1/3 right-16 size-24 rounded-full border border-violet-500/20"
          aria-hidden="true"
        />

        <div className="relative">
          <div className="inline-flex rounded-2xl border border-slate-200/80 bg-white/90 px-3.5 py-2 shadow-sm backdrop-blur-md">
            <Brand subtitle="Campus operations" />
          </div>
        </div>

        <div className="relative my-auto max-w-md space-y-5 py-8">
          <Badge className="border border-cyan-200/80 bg-white/85 text-[#0f172a] shadow-xs backdrop-blur-sm">
            <ShieldCheck className="size-3.5 text-cyan-600" />
            Smart campus maintenance
          </Badge>

          <h2 className="text-2xl font-semibold tracking-tight text-balance text-[#173B72] xl:text-3xl">
            Every campus issue, tracked to the fix.
          </h2>
          <p className="text-sm leading-relaxed text-[#34445B]">
            CampusFix gives students, maintenance staff, and administrators one
            shared workflow — so nothing gets lost between departments.
          </p>

          <ul className="space-y-2.5 text-sm">
            {highlights.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500/15 to-violet-500/15 ring-1 ring-primary/15">
                  <CheckCircle2 className="size-3.5 text-primary" />
                </span>
                <span className="text-slate-700">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-4 grid grid-cols-3 gap-3 border-t border-slate-200/80 pt-5">
          {brandStats.map((stat) => (
            <div key={stat.label}>
              <p className="text-xl font-semibold tabular-nums text-[#0f172a]">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[0.7rem] leading-snug text-slate-500">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </aside>

      <main className="relative flex flex-col bg-white">
        {/* Soft cyan & lavender ambient shapes behind the auth card. */}
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          <div className="absolute -top-32 right-[-8rem] size-96 rounded-full bg-cyan-200/25 blur-3xl" />
          <div className="absolute bottom-[-10rem] left-[-8rem] size-[24rem] rounded-full bg-violet-200/25 blur-3xl" />
        </div>

        <div className="relative flex items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-10">
          <div className="lg:hidden">
            <Brand />
          </div>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/85 px-3 py-1.5 text-sm font-medium text-slate-600 shadow-xs backdrop-blur transition-colors hover:border-cyan-300 hover:text-[#0f172a]"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </Link>
        </div>

        <div className="relative flex flex-1 items-center justify-center px-4 pt-2 pb-10 sm:px-6 sm:pb-14">
          <div className="w-full max-w-md">
            <Card className="cf-card-3d gap-6 rounded-3xl border-slate-200/85 bg-white/82 py-0 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.12)] backdrop-blur-xl">
              <CardHeader className="px-6 pt-7 sm:px-8">
                {eyebrow ? (
                  <Badge
                    variant="outline"
                    className="mb-1 w-fit border-cyan-200/80 bg-cyan-50/60 text-[0.65rem] font-semibold tracking-wider text-primary uppercase"
                  >
                    {eyebrow}
                  </Badge>
                ) : null}
                <h1 className="font-heading text-2xl leading-snug font-semibold tracking-tight text-[#173B72]">
                  {title}
                </h1>
                <CardDescription className="leading-relaxed text-[#64748B]">
                  {description}
                </CardDescription>
              </CardHeader>

              <CardContent className="px-6 pb-7 sm:px-8">
                {children}
              </CardContent>

              {footer ? (
                <CardFooter className="justify-center border-t border-slate-200/80 bg-[#F7F8FC]/90 px-6 py-4 text-sm text-slate-600 sm:px-8">
                  {footer}
                </CardFooter>
              ) : null}
            </Card>

            <p className="mt-5 text-center text-xs text-slate-500">
              Sessions stay on this device and are cleared when you sign out.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
