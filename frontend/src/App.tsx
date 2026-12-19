import { Suspense, lazy, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Preloader from '@/components/Preloader'
import ProtectedRoute from '@/components/ProtectedRoute'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import DashboardLayout from '@/layouts/DashboardLayout'
import Home from '@/pages/Home'

const AdminDashboard = lazy(() => import('@/pages/AdminDashboard'))
const AdminLogin = lazy(() => import('@/pages/AdminLogin'))
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'))
const PreloaderDemo = lazy(() => import('@/pages/PreloaderDemo'))
const ProfileSettings = lazy(() => import('@/pages/ProfileSettings'))
const Register = lazy(() => import('@/pages/Register'))
const ReportIssue = lazy(() => import('@/pages/ReportIssue'))
const StaffDashboard = lazy(() => import('@/pages/StaffDashboard'))
const StaffLogin = lazy(() => import('@/pages/StaffLogin'))
const StudentDashboard = lazy(() => import('@/pages/StudentDashboard'))
const StudentLogin = lazy(() => import('@/pages/StudentLogin'))
const TrackIssue = lazy(() => import('@/pages/TrackIssue'))

function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center p-8 text-sm text-slate-500">
      <Loader2 className="mr-2 size-4 animate-spin text-primary" />
      Loading workspace…
    </div>
  )
}

function AppRoutes() {
  const { initializing, initError, retryInitialization, dismissInitError } =
    useAuth()
  const location = useLocation()
  const [homePreloaderDone, setHomePreloaderDone] = useState(false)
  const showHomePreloader = location.pathname === '/' && !homePreloaderDone

  return (
    <>
      {showHomePreloader ? (
        <Preloader
          active={initializing}
          error={initError}
          onRetry={retryInitialization}
          onContinueAnyway={dismissInitError}
          onComplete={() => setHomePreloaderDone(true)}
        />
      ) : null}

      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<Home ready={!showHomePreloader} />} />
          <Route path="/preloader-demo" element={<PreloaderDemo />} />
          <Route path="/login" element={<Navigate to="/student/login" replace />} />
          <Route path="/student/login" element={<StudentLogin />} />
          <Route path="/staff/login" element={<StaffLogin />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/register" element={<Register />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route
                path="/student"
                element={
                  <ProtectedRoute roles={['student']}>
                    <StudentDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/staff"
                element={
                  <ProtectedRoute roles={['staff', 'admin']}>
                    <StaffDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/report"
                element={
                  <ProtectedRoute roles={['student']}>
                    <ReportIssue />
                  </ProtectedRoute>
                }
              />
              <Route path="/track" element={<TrackIssue />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/settings" element={<ProfileSettings />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
