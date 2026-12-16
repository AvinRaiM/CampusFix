import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Bell, LogOut, Menu, PlusCircle, X } from 'lucide-react'
import Brand from '@/components/Brand'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import { getAccountIdentifier, getInitials } from '@/lib/format'
import { homeForRole, roleLabel } from '@/lib/roles'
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

const portalLinks = [
  { label: 'Staff Portal', to: '/staff/login' },
  { label: 'Admin Portal', to: '/admin/login' },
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
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const isDashboard = variant === 'dashboard'
  const initials = user ? getInitials(user.displayName) : 'CF'

  const toggleNavigation = () => {
    if (onMenuClick) {
      onMenuClick()
      return
    }
    setMobileOpen((open) => !open)
  }

  const handleSignOut = () => {
    const loginPath =
      user?.role === 'admin'
        ? '/admin/login'
        : user?.role === 'staff'
          ? '/staff/login'
          : '/student/login'

    logout()
    setMobileOpen(false)
    navigate(loginPath, { replace: true })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-2 px-3 sm:gap-4 sm:px-4 md:px-6">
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

            <span
              className="mx-1 hidden h-5 w-px bg-border lg:block"
              aria-hidden="true"
            />

            {portalLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={(props) =>
                  cn(navLinkClass(props), 'hidden lg:inline-flex')
                }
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
            {user ? `${roleLabel(user.role)} session` : 'Operations console'}
          </Badge>
        )}

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          {isDashboard ? (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="relative hidden sm:inline-flex"
                aria-label="Notifications (not yet available)"
              >
                <Bell />
                <span
                  className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-rose-500 ring-2 ring-background"
                  aria-hidden="true"
                />
              </Button>

              {user?.role === 'student' ? (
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
              ) : null}

              {user ? (
                <div className="hidden items-center gap-2 rounded-full border bg-card py-1 pr-3 pl-1 lg:flex">
                  <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-[0.65rem] font-semibold text-primary">
                    {initials}
                  </span>
                  <div className="leading-tight">
                    <p className="max-w-40 truncate text-xs font-medium">
                      {user.displayName}
                    </p>
                    <p className="text-[0.65rem] text-muted-foreground">
                      {roleLabel(user.role)} account
                    </p>
                  </div>
                </div>
              ) : null}
            </>
          ) : user ? (
            <>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="hidden sm:inline-flex"
              >
                <Link to={homeForRole(user.role)}>Dashboard</Link>
              </Button>

              <div className="hidden items-center gap-2 rounded-full border bg-card py-1 pr-3 pl-1 lg:flex">
                <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-[0.65rem] font-semibold text-primary">
                  {initials}
                </span>
                <div className="leading-tight">
                  <p className="max-w-40 truncate text-xs font-medium">
                    {user.displayName}
                  </p>
                  <p className="text-[0.65rem] text-muted-foreground">
                    {roleLabel(user.role)}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleSignOut}
                aria-label="Sign out"
              >
                <LogOut />
              </Button>
            </>
          ) : (
            <>
              {/* Authentication actions stay visible at every breakpoint and
                  never depend on the hamburger menu. */}
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="whitespace-nowrap px-2 text-[0.7rem] sm:px-3 sm:text-sm"
              >
                <Link to="/student/login">Sign in</Link>
              </Button>
              <Button
                asChild
                size="sm"
                className="whitespace-nowrap px-2 text-[0.7rem] sm:px-3 sm:text-sm"
              >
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

            <span className="mt-1 border-t pt-1" aria-hidden="true" />

            {portalLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </NavLink>
            ))}

            {user ? (
              <div className="mt-2 flex items-center justify-between gap-3 border-t pt-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium">
                    {user.displayName}
                  </p>
                  <p className="truncate text-[0.7rem] text-muted-foreground">
                    {roleLabel(user.role)} · {getAccountIdentifier(user)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                >
                  <LogOut />
                  Sign out
                </Button>
              </div>
            ) : null}
          </nav>
        </div>
      ) : null}
    </header>
  )
}
