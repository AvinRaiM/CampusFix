import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { LogOut, Menu, PlusCircle, X } from 'lucide-react'
import Brand from '@/components/Brand'
import NotificationBell from '@/components/NotificationBell'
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
  { label: 'Report Issue', to: '/report' },
  { label: 'Track Issue', to: '/track' },
]

function navLinkClass({ isActive }: { isActive: boolean }) {
  return cn(
    'rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-200',
    isActive
      ? 'bg-[#4338CA] text-white shadow-[0_6px_16px_-6px_rgba(67,56,202,0.45)]'
      : 'text-[#172554] hover:-translate-y-0.5 hover:bg-[#EFF6FF] hover:text-[#2563EB]',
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
    <header
      className={
        isDashboard
          ? 'sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-xl supports-[backdrop-filter]:bg-white/85'
          : 'sticky top-3 z-40 mx-auto w-full max-w-7xl px-3 sm:px-4 md:px-6'
      }
    >
      {isDashboard ? (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-[#4338CA] via-[#2563EB] to-[#8B5CF6]"
          aria-hidden="true"
        />
      ) : null}
      <div
        className={
          isDashboard
            ? 'flex h-16 w-full items-center gap-2 px-3 sm:gap-4 sm:px-5 lg:px-6'
            : 'flex h-16 w-full items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF]/95 px-3 shadow-[0_12px_36px_-14px_rgba(23,37,84,0.10)] backdrop-blur-xl supports-[backdrop-filter]:bg-[#FFFFFF]/90 sm:gap-4 sm:px-5'
        }
      >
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
            {user ? `${roleLabel(user.role)} session` : 'Operations console'}
          </Badge>
        )}

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          {isDashboard ? (
            <>
              <NotificationBell />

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
                <div className="hidden items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 py-1 pr-3 pl-1 shadow-xs lg:flex">
                  <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-[0.65rem] font-semibold text-primary">
                    {initials}
                  </span>
                  <div className="leading-tight">
                    <p className="max-w-40 truncate text-xs font-medium text-[#0f172a]">
                      {user.displayName}
                    </p>
                    <p className="text-[0.65rem] text-slate-500">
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

              <div className="hidden items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 py-1 pr-3 pl-1 shadow-xs lg:flex">
                <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-[0.65rem] font-semibold text-primary">
                  {initials}
                </span>
                <div className="leading-tight">
                  <p className="max-w-40 truncate text-xs font-medium text-[#0f172a]">
                    {user.displayName}
                  </p>
                  <p className="text-[0.65rem] text-slate-500">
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
                className="rounded-xl px-2 text-[0.7rem] whitespace-nowrap text-[#172554] transition-all hover:bg-[#EFF6FF] hover:text-[#2563EB] sm:px-3.5 sm:text-sm"
              >
                <Link to="/student/login">Sign In</Link>
              </Button>
              <Button
                asChild
                size="sm"
                className="rounded-xl bg-[#4338CA] px-2.5 text-[0.7rem] font-semibold whitespace-nowrap text-white shadow-[0_6px_18px_-6px_rgba(67,56,202,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3730A3] sm:px-4 sm:text-sm"
              >
                <Link to="/register">
                  <span className="sm:hidden">Sign Up</span>
                  <span className="hidden sm:inline">Create Account</span>
                </Link>
              </Button>
            </>
          )}

          <Button
            type="button"
            variant="outline"
            size="icon"
            className={isDashboard ? 'shrink-0 lg:hidden' : 'shrink-0 md:hidden'}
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
        <div className="animate-in fade-in-0 slide-in-from-top-2 mt-2 rounded-2xl border border-slate-200/85 bg-white/95 shadow-xl backdrop-blur-xl duration-200 md:hidden">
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

            {user ? (
              <NavLink
                to={homeForRole(user.role)}
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                Dashboard
              </NavLink>
            ) : null}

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
