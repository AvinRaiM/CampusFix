import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Bell, LogIn, Menu, PlusCircle, X } from 'lucide-react'
import Brand from '@/components/Brand'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type NavbarProps = {
  onMenuClick?: () => void
  variant?: 'public' | 'dashboard'
}

const publicLinks = [
  { label: 'Home', to: '/' },
  { label: 'Report issue', to: '/report' },
  { label: 'Track issue', to: '/track' },
]

function navLinkClass({ isActive }: { isActive: boolean }) {
  return cn(
    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-primary/10 text-primary'
      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
  )
}

export default function Navbar({
  onMenuClick,
  variant = 'public',
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const isDashboard = variant === 'dashboard'

  const toggleNavigation = () => {
    if (onMenuClick) {
      onMenuClick()
      return
    }
    setMobileOpen((open) => !open)
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-4 px-4 md:px-6">
        <Brand subtitle={isDashboard ? 'Operations console' : undefined} />

        {!isDashboard ? (
          <nav
            className="ml-2 hidden items-center gap-1 md:flex"
            aria-label="Main navigation"
          >
            {publicLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={navLinkClass}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        ) : (
          <Badge
            variant="outline"
            className="ml-1 hidden border-dashed text-[0.65rem] font-semibold tracking-wider text-muted-foreground uppercase sm:inline-flex"
          >
            Demo build
          </Badge>
        )}

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {isDashboard ? (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="relative hidden sm:inline-flex"
                aria-label="Notifications (demo)"
              >
                <Bell />
                <span
                  className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-rose-500 ring-2 ring-background"
                  aria-hidden="true"
                />
              </Button>

              <Button
                asChild
                variant="outline"
                size="sm"
                className="hidden sm:inline-flex"
              >
                <Link to="/report">
                  <PlusCircle />
                  Report issue
                </Link>
              </Button>

              <div className="hidden items-center gap-2 rounded-full border bg-card py-1 pr-3 pl-1 lg:flex">
                <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-[0.65rem] font-semibold text-primary">
                  AJ
                </span>
                <div className="leading-tight">
                  <p className="text-xs font-medium">Alex Johnson</p>
                  <p className="text-[0.65rem] text-muted-foreground">
                    Demo session
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="hidden sm:inline-flex"
              >
                <Link to="/login">
                  <LogIn />
                  Sign in
                </Link>
              </Button>
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link to="/register">Create account</Link>
              </Button>
            </>
          )}

          <Button
            type="button"
            variant="outline"
            size="icon"
            className={isDashboard ? 'lg:hidden' : 'md:hidden'}
            onClick={toggleNavigation}
            aria-expanded={isDashboard ? undefined : mobileOpen}
            aria-label={
              isDashboard
                ? 'Open navigation menu'
                : mobileOpen
                  ? 'Close menu'
                  : 'Open menu'
            }
          >
            {!isDashboard && mobileOpen ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      {!isDashboard && mobileOpen ? (
        <div className="animate-in fade-in-0 slide-in-from-top-2 border-t bg-background/95 duration-200 md:hidden">
          <nav
            className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-4 py-4"
            aria-label="Mobile navigation"
          >
            {publicLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </NavLink>
            ))}

            <div className="mt-3 grid gap-2 border-t pt-3">
              <Button asChild variant="outline">
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <LogIn />
                  Sign in
                </Link>
              </Button>
              <Button asChild>
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  Create account
                </Link>
              </Button>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  )
}
