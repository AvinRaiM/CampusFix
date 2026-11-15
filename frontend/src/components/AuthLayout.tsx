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
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-primary p-10 text-primary-foreground lg:flex lg:flex-col">
        <div
          className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-indigo-700"
          aria-hidden="true"
        />
        <div className="bg-grid absolute inset-0 opacity-15" aria-hidden="true" />
        <div
          className="absolute -top-24 -left-20 size-80 rounded-full bg-white/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -right-24 bottom-0 size-96 rounded-full bg-sky-300/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative">
          <div className="inline-flex rounded-xl bg-background px-3 py-2 shadow-sm">
            <Brand subtitle="Campus operations" />
          </div>
        </div>

        <div className="relative mt-auto max-w-md space-y-6 pt-16">
          <Badge className="border-white/20 bg-white/10 text-primary-foreground">
            <ShieldCheck className="size-3.5" />
            Smart campus maintenance
          </Badge>

          <h2 className="text-3xl font-semibold tracking-tight text-balance">
            Every campus issue, tracked to the fix.
          </h2>
          <p className="text-sm leading-relaxed text-primary-foreground/80">
            CampusFix gives students, maintenance staff, and administrators one
            shared workflow — so nothing gets lost between departments.
          </p>

          <ul className="space-y-3 text-sm">
            {highlights.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary-foreground/90" />
                <span className="text-primary-foreground/85">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-10 grid grid-cols-3 gap-3 border-t border-white/15 pt-6">
          {brandStats.map((stat) => (
            <div key={stat.label}>
              <p className="text-xl font-semibold tabular-nums">{stat.value}</p>
              <p className="mt-0.5 text-[0.7rem] leading-snug text-primary-foreground/70">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </aside>

      <main className="flex flex-col bg-background">
        <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="lg:hidden">
            <Brand />
          </div>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 pb-10 sm:px-6">
          <div className="w-full max-w-md">
            <Card className="gap-5 border-border/70 py-0 shadow-xl shadow-primary/5">
              <CardHeader className="px-6 pt-6">
                {eyebrow ? (
                  <Badge
                    variant="outline"
                    className="mb-1 w-fit text-[0.65rem] font-semibold tracking-wider uppercase"
                  >
                    {eyebrow}
                  </Badge>
                ) : null}
                <h1 className="font-heading text-xl leading-snug font-medium">
                  {title}
                </h1>
                <CardDescription className="leading-relaxed">
                  {description}
                </CardDescription>
              </CardHeader>

              <CardContent className="px-6 pb-6">{children}</CardContent>

              {footer ? (
                <CardFooter className="justify-center border-t bg-muted/30 px-6 py-4 text-sm text-muted-foreground">
                  {footer}
                </CardFooter>
              ) : null}
            </Card>

            <p className="mt-5 text-center text-xs text-muted-foreground">
              Demo environment · No real credentials are stored.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
