import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import type { UiRole } from '@/lib/api-types'
import { homeForRole } from '@/lib/roles'

type ProtectedRouteProps = {
  roles?: UiRole[]
  children?: ReactNode
}

export default function ProtectedRoute({
  roles,
  children,
}: ProtectedRouteProps) {
  const { user, isAuthenticated, initializing } = useAuth()
  const location = useLocation()

  if (initializing) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
        <Loader2 className="size-6 animate-spin text-primary" />
        <p className="text-sm">Restoring your CampusFix session…</p>
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (roles && !roles.includes(user.role)) {
    const destination = homeForRole(user.role)

    if (destination !== location.pathname) {
      return <Navigate to={destination} replace />
    }

    return null
  }

  return children ?? <Outlet />
}
