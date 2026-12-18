import { useEffect } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowUpRight,
  GraduationCap,
  Home,
  Info,
  LogOut,
  PlusCircle,
  Search,
  Shield,
  Wrench,
  X,
} from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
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
]

const dashboardNavByRole: Record<UiRole, NavItem[]> = {
  student: [{ label: 'Student dashboard', to: '/student', icon: GraduationCap }],
  staff: [{ label: 'Staff dashboard', to: '/staff', icon: Wrench }],
  admin: [{ label: 'Admin dashboard', to: '/admin', icon: Shield }],
}

function navItemClass({ isActive }: { isActive: boolean }) {
  return cn(
    'group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200',
    isActive
      ? 'cf-nav-active text-white'
      : 'text-slate-700 hover:bg-[#F7F8FC] hover:text-[#0f172a]',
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
      <p className="px-3 pb-2 text-[0.65rem] font-semibold tracking-[0.16em] text-slate-500 uppercase">
        {title}
      </p>
      <div className="flex flex-col gap-0.5">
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
                      'flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors',
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F7F8FC] text-slate-600 ring-1 ring-slate-200/70 group-hover:bg-white group-hover:text-primary',
                    )}
                  >
                    <Icon className="size-3.5" />
                  </span>
                  <span className="truncate">{item.label}</span>
                  {isActive ? (
                    <span
                      className="ml-auto size-1.5 rounded-full bg-white/80"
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
      className="flex flex-1 flex-col gap-5 overflow-y-auto p-3.5"
      aria-label="Dashboard navigation"
    >
      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/90 p-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 via-blue-600 to-violet-600 text-xs font-semibold text-white shadow-sm shadow-blue-600/20">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#0f172a]">
              {user?.displayName ?? 'CampusFix user'}
            </p>
            <p className="truncate text-[0.7rem] text-slate-500">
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

<<<<<<< HEAD
      <div className="space-y-2.5 border-t border-slate-200/80 pt-4">
        {user?.role === 'student' ? (
          <Button asChild className="cf-btn-primary w-full justify-between">
=======
      <div className="mt-auto space-y-2">
        {user?.role === 'student' ? (
          <Button asChild className="w-full justify-between">
>>>>>>> e1841ee9b35722a3bce1b8399408c5d65d39b657
            <Link to="/report" onClick={onNavigate}>
              <span className="flex items-center gap-2">
                <PlusCircle className="size-4" />
                New report
              </span>
              <ArrowUpRight className="size-3.5 opacity-80" />
            </Link>
          </Button>
        ) : null}

        <div className="rounded-xl border border-dashed border-slate-200 bg-[#F7F8FC]/85 p-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-[#0f172a]">
            <Info className="size-3.5 text-primary" />
            Live session
          </p>
          <p className="mt-1 truncate text-[0.7rem] leading-relaxed text-slate-500">
            {user
              ? getAccountIdentifier(user)
              : 'Your account is connected to CampusFix.'}
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          className="h-9 w-full justify-start gap-3 rounded-xl px-3 text-sm font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600"
          onClick={handleSignOut}
        >
          <LogOut className="size-4" />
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
      <aside className="cf-sidebar sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 flex-col border-r border-slate-200/80 lg:flex">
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
            className="absolute inset-0 bg-slate-900/20 backdrop-blur-xs transition-opacity"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="animate-in slide-in-from-left-4 fade-in-0 absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white/95 backdrop-blur-xl shadow-2xl duration-200">
            <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-4">
              <Brand onClick={onClose} subtitle="Operations console" />
              <Button
                type="button"
                variant="ghost"
                size="icon"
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
