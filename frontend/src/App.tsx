import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Preloader from '@/components/Preloader'
import ProtectedRoute from '@/components/ProtectedRoute'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import DashboardLayout from '@/layouts/DashboardLayout'
import AdminDashboard from '@/pages/AdminDashboard'
import AdminLogin from '@/pages/AdminLogin'
import Home from '@/pages/Home'
import PreloaderDemo from '@/pages/PreloaderDemo'
import Register from '@/pages/Register'
import ReportIssue from '@/pages/ReportIssue'
import StaffDashboard from '@/pages/StaffDashboard'
import StaffLogin from '@/pages/StaffLogin'
import StudentDashboard from '@/pages/StudentDashboard'
import StudentLogin from '@/pages/StudentLogin'
import TrackIssue from '@/pages/TrackIssue'

function AppRoutes() {
  const location = useLocation()
  const {
    initializing,
    initProgress,
    initError,
    retryInitialization,
    dismissInitError,
  } = useAuth()

  const skipPreloader =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/staff')

  return (
    <>
      {!skipPreloader ? (
        <Preloader
          active={initializing || Boolean(initError)}
          progress={initProgress}
          error={initError}
          onRetry={retryInitialization}
          onContinueAnyway={dismissInitError}
        />
      ) : null}

      <Routes>
        <Route path="/" element={<Home />} />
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
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/preloader-demo" element={<PreloaderDemo />} />
        <Route
          path="*"
          element={
            <AuthProvider>
              <AppRoutes />
            </AuthProvider>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
