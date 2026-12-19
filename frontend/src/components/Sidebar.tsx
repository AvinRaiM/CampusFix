import { useEffect } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  Bell,
  GraduationCap,
  Home,
  Info,
  LogOut,
  PlusCircle,
  Search,
  Settings,
  Shield,
  Wrench,
  X,
} from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import Brand from '@/components/Brand'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import type { UiRole } from '@/lib/api-types'
import { getAccountIdentifier, getInitials } from '@/lib/format'
import { roleLabel } from '@/lib/roles'
import { cn } from '@/lib/utils'

type SidebarProps = {
  open: boolean
  onClose: () => void
}

type NavItem = {
  label: string
  to: string
  icon: LucideIcon
}

const workspaceNav: NavItem[] = [
  { label: 'Home', to: '/', icon: Home },
  { label: 'Report issue', to: '/report', icon: PlusCircle },
  { label: 'Track issue', to: '/track', icon: Search },
  { label: 'Notifications', to: '/notifications', icon: Bell },
  { label: 'Profile & settings', to: '/settings', icon: Settings },
]

const dashboardNavByRole: Record<UiRole, NavItem[]> = {
  student: [{ label: 'Student dashboard', to: '/student', icon: GraduationCap }],
  staff: [{ label: 'Staff dashboard', to: '/staff', icon: Wrench }],
  admin: [{ label: 'Admin dashboard', to: '/admin', icon: Shield }],
}

function navItemClass({ isActive }: { isActive: boolean }) {
  return cn(
    'group flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors duration-200',
    isActive
      ? 'cf-nav-active font-semibold text-[#FFFFFF]'
      : 'bg-transparent font-medium text-[var(--cf-sidebar-text)] hover:bg-[var(--cf-sidebar-hover)] hover:text-[#FFFFFF]',
  )
}

function NavGroup({
  title,
  items,
  onNavigate,
}: {
  title: string
  items: NavItem[]
  onNavigate?: () => void
}) {
  return (
    <div>
      <p className="px-3 pt-1 pb-2 text-[0.65rem] font-semibold tracking-[0.14em] text-[var(--cf-sidebar-muted)] uppercase">
        {title}
      </p>
      <div className="flex flex-col gap-1">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={navItemClass}
              onClick={onNavigate}
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-200',
                      isActive
                        ? 'bg-white/20 text-[#FFFFFF]'
                        : 'bg-white/5 text-[var(--cf-sidebar-icon)] group-hover:bg-white/10 group-hover:text-[var(--cf-cyan)]',
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="truncate">{item.label}</span>
                  {isActive ? (
                    <span
                      className="ml-auto size-2 rounded-full bg-[var(--cf-cyan)]"
                      aria-hidden="true"
                    />
                  ) : null}
                </>
              )}
            </NavLink>
          )
        })}
      </div>
    </div>
  )
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const dashboardItems = user ? dashboardNavByRole[user.role] : []
  const workspaceItems =
    user?.role === 'student'
      ? workspaceNav
      : workspaceNav.filter((item) => item.to !== '/report')
  const initials = user ? getInitials(user.displayName) : 'CF'

  const handleSignOut = () => {
    const loginPath =
      user?.role === 'admin'
        ? '/admin/login'
        : user?.role === 'staff'
          ? '/staff/login'
          : '/student/login'

    logout()
    onNavigate?.()
    navigate(loginPath, { replace: true })
  }

  return (
    <nav
      className="flex flex-1 flex-col gap-4 overflow-y-auto bg-[var(--cf-sidebar-bg)] p-3.5"
      aria-label="Dashboard navigation"
    >
      <div className="rounded-xl border border-[var(--cf-sidebar-border)] bg-[var(--cf-sidebar-secondary)] p-3.5 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--cf-primary)] text-xs font-semibold text-[#FFFFFF]">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#FFFFFF]">
              {user?.displayName ?? 'CampusFix user'}
            </p>
            <p className="truncate text-[0.7rem] text-[var(--cf-sidebar-muted)]">
              {user ? `${roleLabel(user.role)} account` : 'Signed in'}
            </p>
          </div>
        </div>
      </div>

      <NavGroup title="Workspace" items={workspaceItems} onNavigate={onNavigate} />

      {dashboardItems.length > 0 ? (
        <NavGroup
          title="Dashboards"
          items={dashboardItems}
          onNavigate={onNavigate}
        />
      ) : null}

      <div className="mt-auto space-y-2.5 border-t border-[var(--cf-sidebar-border)] pt-4">
        <div className="rounded-xl border border-[var(--cf-sidebar-border)] bg-[var(--cf-sidebar-secondary)] p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#FFFFFF]">
              <Info className="size-3.5 text-[var(--cf-cyan)]" />
              Live session
            </p>
            <span
              className="size-2 rounded-full bg-[var(--cf-success)]"
              title="Online"
              aria-label="Online"
            />
          </div>
          <p className="mt-1 truncate text-[0.7rem] leading-relaxed text-[var(--cf-sidebar-muted)]">
            {user
              ? getAccountIdentifier(user)
              : 'Your account is connected to CampusFix.'}
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          className="group h-9 w-full justify-start gap-3 rounded-xl px-3 text-sm font-medium text-[var(--cf-sidebar-text)] transition-colors duration-200 hover:bg-[#3A1D2A] hover:text-[var(--cf-danger)]"
          onClick={handleSignOut}
        >
          <LogOut className="size-4 text-[var(--cf-sidebar-icon)] transition-colors duration-200 group-hover:text-[var(--cf-danger)]" />
          Sign out
        </Button>
      </div>
    </nav>
  )
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  useEffect(() => {
    if (!open) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  return (
    <>
      <aside className="cf-sidebar sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 flex-col border-r border-[var(--cf-sidebar-border)] bg-[var(--cf-sidebar-bg)] lg:flex">
        <SidebarContent />
      </aside>

      {open ? (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs transition-opacity"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="animate-in slide-in-from-left-4 fade-in-0 absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-[var(--cf-sidebar-border)] bg-[var(--cf-sidebar-bg)] shadow-2xl duration-200">
            <div className="flex h-16 items-center justify-between border-b border-[var(--cf-sidebar-border)] bg-[var(--cf-sidebar-bg)] px-4">
              <Brand onClick={onClose} subtitle="Operations console" tone="dark" />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-[var(--cf-sidebar-muted)] hover:bg-[var(--cf-sidebar-hover)] hover:text-[#FFFFFF]"
                onClick={onClose}
                aria-label="Close navigation menu"
              >
                <X />
              </Button>
            </div>
            <SidebarContent onNavigate={onClose} />
          </aside>
        </div>
      ) : null}
    </>
  )
}
