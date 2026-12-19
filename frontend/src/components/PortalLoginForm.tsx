import { useState } from 'react'
import type { FormEvent } from 'react'
import { KeyRound, Loader2, LogIn, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '@/components/AuthLayout'
import PasswordInput from '@/components/PasswordInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/context/AuthContext'
import {
  firebaseErrorMessage,
  isFirebaseConfigured,
  sendFirebasePasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutFirebase,
} from '@/lib/firebase'
import { homeForRole } from '@/lib/roles'
import { ApiError } from '@/services/api'

type PortalLoginFormProps = {
  portal: 'staff' | 'admin'
  eyebrow: string
  title: string
  description: string
}

type FieldErrors = {
  email?: string
  password?: string
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.86c2.26-2.09 3.56-5.16 3.56-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  )
}

export default function PortalLoginForm({
  portal,
  eyebrow,
  title,
  description,
}: PortalLoginFormProps) {
  const { firebaseLogin } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [apiError, setApiError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [emailLoading, setEmailLoading] = useState(false)
  const [resetLoading, setResetLoading] = useState(false)

  const busy = googleLoading || emailLoading

  const completeLogin = async (idToken: string) => {
    const user = await firebaseLogin(idToken, portal, remember)
    navigate(homeForRole(user.role), { replace: true })
  }

  const resolveError = (error: unknown): string =>
    error instanceof ApiError ? error.message : firebaseErrorMessage(error)

  const handleGoogle = async () => {
    setApiError(null)
    setNotice(null)

    if (!isFirebaseConfigured) {
      setApiError(
        'Firebase is not configured. Add the VITE_FIREBASE_* values to frontend/.env.',
      )
      return
    }

    try {
      setGoogleLoading(true)
      const idToken = await signInWithGoogle()
      await completeLogin(idToken)
    } catch (error) {
      // A rejected portal must not leave the browser holding a Google session
      // that could be silently reused.
      await signOutFirebase()
      setApiError(resolveError(error))
    } finally {
      setGoogleLoading(false)
    }
  }

  const handleEmailSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setApiError(null)
    setNotice(null)

    const nextErrors: FieldErrors = {}
    const trimmedEmail = email.trim().toLowerCase()

    if (!trimmedEmail) {
      nextErrors.email = 'Enter your email address.'
    } else if (!emailPattern.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (!password) nextErrors.password = 'Enter your password.'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    if (!isFirebaseConfigured) {
      setApiError(
        'Firebase is not configured. Add the VITE_FIREBASE_* values to frontend/.env.',
      )
      return
    }

    try {
      setEmailLoading(true)
      const idToken = await signInWithEmail(trimmedEmail, password)
      await completeLogin(idToken)
    } catch (error) {
      await signOutFirebase()
      setApiError(resolveError(error))
    } finally {
      setEmailLoading(false)
    }
  }

  const handleForgotPassword = async () => {
    setApiError(null)
    setNotice(null)

    const trimmedEmail = email.trim().toLowerCase()

    if (!trimmedEmail || !emailPattern.test(trimmedEmail)) {
      setErrors((current) => ({
        ...current,
        email: 'Enter your account email to reset your password.',
      }))
      return
    }

    if (!isFirebaseConfigured) {
      setApiError(
        'Firebase is not configured. Add the VITE_FIREBASE_* values to frontend/.env.',
      )
      return
    }

    try {
      setResetLoading(true)
      await sendFirebasePasswordReset(trimmedEmail)
      setNotice(
        `Password reset email sent to ${trimmedEmail}. Check your inbox and spam folder.`,
      )
    } catch (error) {
      setApiError(firebaseErrorMessage(error))
    } finally {
      setResetLoading(false)
    }
  }

  return (
    <AuthLayout
      eyebrow={eyebrow}
      title={title}
      description={description}
      variant={portal === 'staff' ? 'staff' : 'default'}
      footer={
        <div className="space-y-1.5 text-center text-xs">
          <p>
            Student?{' '}
            <Link
              to="/student/login"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Use the student portal
            </Link>
          </p>
          <p>
            {portal === 'staff' ? 'Administrator?' : 'Maintenance staff?'}{' '}
            <Link
              to={portal === 'staff' ? '/admin/login' : '/staff/login'}
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              {portal === 'staff' ? 'Open the admin portal' : 'Open the staff portal'}
            </Link>
          </p>
        </div>
      }
    >
      <div className="space-y-4">
        {!isFirebaseConfigured ? (
          <p
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800"
          >
            Firebase is not configured yet. Add the <code>VITE_FIREBASE_*</code>{' '}
            values to <code>frontend/.env</code> and restart the dev server.
          </p>
        ) : null}

        <form className="space-y-4" onSubmit={handleEmailSubmit} noValidate>
          <div className="space-y-2">
            <label htmlFor={`${portal}-email`} className="text-sm font-medium">
              {portal === 'admin' ? 'Administrator email' : 'Staff email'}
            </label>
            <div className="relative">
              <Input
                id={`${portal}-email`}
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="you@campus.edu"
                className="cf-input h-10 pl-9"
                value={email}
                maxLength={254}
                spellCheck={false}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (errors.email) {
                    setErrors((current) => ({ ...current, email: undefined }))
                  }
                }}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? `${portal}-email-error` : undefined}
                required
              />
              <span className="pointer-events-none absolute inset-y-0 left-0 flex w-9 items-center justify-center text-muted-foreground">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="size-4"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2.5" />
                  <path d="m3.5 7 8.5 6 8.5-6" />
                </svg>
              </span>
            </div>
            {errors.email ? (
              <p id={`${portal}-email-error`} className="text-xs text-destructive">
                {errors.email}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label
              htmlFor={`${portal}-password`}
              className="text-sm font-medium"
            >
              Password
            </label>
            <PasswordInput
              id={`${portal}-password`}
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              className="cf-input h-10"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (errors.password) {
                  setErrors((current) => ({ ...current, password: undefined }))
                }
              }}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? `${portal}-password-error` : undefined
              }
              required
            />
            {errors.password ? (
              <p
                id={`${portal}-password-error`}
                className="text-xs text-destructive"
              >
                {errors.password}
              </p>
            ) : null}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={resetLoading}
              className="text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none disabled:opacity-60"
            >
              {resetLoading ? 'Sending reset email…' : 'Forgot password?'}
            </button>
          </div>

          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              name="remember"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="size-4 rounded border-input accent-primary"
            />
            Keep me signed in on this device
          </label>

          {notice ? (
            <p
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-800"
            >
              {notice}
            </p>
          ) : null}

          {apiError ? (
            <p
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs leading-relaxed text-destructive"
            >
              {apiError}
            </p>
          ) : null}

          <Button
            type="submit"
            className="cf-btn-primary h-11 w-full rounded-xl font-semibold"
            disabled={busy || !isFirebaseConfigured}
          >
            {emailLoading ? (
              <Loader2 className="animate-spin" />
            ) : (
              <LogIn className="size-4" />
            )}
            {emailLoading ? 'Signing in…' : 'Sign in with email'}
          </Button>
        </form>

        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-border" aria-hidden="true" />
          <span className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            or continue with google
          </span>
          <span className="h-px flex-1 bg-border" aria-hidden="true" />
        </div>

        <Button
          type="button"
          variant="outline"
          className="h-11 w-full rounded-xl border-slate-200 bg-white font-semibold text-[#0f172a] shadow-xs hover:bg-[#F7F8FC]"
          onClick={handleGoogle}
          disabled={busy || !isFirebaseConfigured}
        >
          {googleLoading ? (
            <Loader2 className="animate-spin" />
          ) : (
            <GoogleMark />
          )}
          {googleLoading ? 'Connecting to Google…' : 'Continue with Google'}
        </Button>

        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-[#F7F8FC] p-3 text-xs leading-relaxed text-slate-600">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
          <p>
            Access is limited to accounts authorized by the CampusFix
            administrator. Google sign-in proves your identity but never grants
            a role by itself.
          </p>
        </div>

        <p className="flex items-center justify-center gap-1.5 text-center text-[0.7rem] text-muted-foreground">
          <KeyRound className="size-3.5" />
          Password recovery is handled securely by Firebase.
        </p>
      </div>
    </AuthLayout>
  )
}
