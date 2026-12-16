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
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <div className="cf-ambient-bg grid min-h-dvh overflow-hidden lg:grid-cols-[1.05fr_1fr]">
      <aside className="cf-sidebar relative hidden overflow-x-hidden overflow-y-auto p-8 text-white lg:flex lg:h-dvh lg:flex-col xl:p-10">
        {/* Calm blue gradient with soft light shapes, kept low-contrast. */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-sky-600 via-blue-700 to-indigo-900"
          aria-hidden="true"
        />
        <div className="bg-grid absolute inset-0 opacity-10" aria-hidden="true" />
        <div
          className="absolute -top-24 -left-24 size-96 rounded-full bg-sky-300/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -right-28 -bottom-20 size-[26rem] rounded-full bg-indigo-400/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute top-1/3 right-10 size-40 rounded-full border border-white/10"
          aria-hidden="true"
        />
        <div
          className="absolute top-1/3 right-16 size-24 rounded-full border border-white/10"
          aria-hidden="true"
        />

        <div className="relative">
          <div className="inline-flex rounded-2xl bg-white px-3 py-2 shadow-lg shadow-blue-950/20">
            <Brand subtitle="Campus operations" />
          </div>
        </div>

        <div className="relative my-auto max-w-md space-y-5 py-8">
          <Badge className="border-white/25 bg-white/15 text-white backdrop-blur-sm">
            <ShieldCheck className="size-3.5" />
            Smart campus maintenance
          </Badge>

          <h2 className="text-2xl font-semibold tracking-tight text-balance xl:text-3xl">
            Every campus issue, tracked to the fix.
          </h2>
          <p className="text-sm leading-relaxed text-sky-50/85">
            CampusFix gives students, maintenance staff, and administrators one
            shared workflow — so nothing gets lost between departments.
          </p>

          <ul className="space-y-2.5 text-sm">
            {highlights.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <CheckCircle2 className="size-3.5 text-sky-50" />
                </span>
                <span className="text-sky-50/90">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-4 grid grid-cols-3 gap-3 border-t border-white/15 pt-5">
          {brandStats.map((stat) => (
            <div key={stat.label}>
              <p className="text-xl font-semibold tabular-nums">{stat.value}</p>
              <p className="mt-0.5 text-[0.7rem] leading-snug text-sky-50/70">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </aside>

      <main className="relative flex flex-col bg-gradient-to-b from-sky-50 via-slate-50 to-white">
        {/* Decorative shapes stay behind the form and never intercept clicks. */}
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          <div className="absolute -top-32 right-[-8rem] size-96 rounded-full bg-sky-200/50 blur-3xl" />
          <div className="absolute bottom-[-10rem] left-[-8rem] size-[24rem] rounded-full bg-indigo-200/40 blur-3xl" />
        </div>

        <div className="relative flex items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-10">
          <div className="lg:hidden">
            <Brand />
          </div>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-sky-100 bg-white/80 px-3 py-1.5 text-sm font-medium text-muted-foreground shadow-sm backdrop-blur transition-colors hover:border-sky-200 hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </Link>
        </div>

        <div className="relative flex flex-1 items-center justify-center px-4 pt-2 pb-10 sm:px-6 sm:pb-14">
          <div className="w-full max-w-md">
            <Card className="cf-card-3d gap-6 rounded-3xl border-white/60 bg-white/90 py-0 shadow-[0_32px_80px_-24px_rgba(30,64,175,0.35)] ring-1 ring-sky-100/60 backdrop-blur-md">
              <CardHeader className="px-6 pt-7 sm:px-8">
                {eyebrow ? (
                  <Badge
                    variant="outline"
                    className="mb-1 w-fit border-sky-200 bg-sky-50/80 text-[0.65rem] font-semibold tracking-wider text-sky-700 uppercase"
                  >
                    {eyebrow}
                  </Badge>
                ) : null}
                <h1 className="font-heading text-2xl leading-snug font-semibold tracking-tight">
                  {title}
                </h1>
                <CardDescription className="leading-relaxed">
                  {description}
                </CardDescription>
              </CardHeader>

              <CardContent className="px-6 pb-7 sm:px-8">
                {children}
              </CardContent>

              {footer ? (
                <CardFooter className="justify-center border-t border-sky-100 bg-sky-50/60 px-6 py-4 text-sm text-muted-foreground sm:px-8">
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
