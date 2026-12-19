import { useState } from 'react'
import type { FormEvent } from 'react'
import { KeyRound, Loader2, LogIn, Mail, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import FloatingAuthCard from '@/components/FloatingAuthCard'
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
    <FloatingAuthCard
      portalLabel={eyebrow}
      title={title}
      description={description}
      footer={
        <div className="space-y-1.5 text-center text-xs text-[#A7B4CA]">
          <p>
            Student?{' '}
            <Link
              to="/student/login"
              className="font-semibold text-[#22D3EE] underline-offset-4 transition-colors hover:text-[#67E8F9] hover:underline focus-visible:underline focus-visible:outline-none"
            >
              Use the student portal
            </Link>
          </p>
          <p>
            {portal === 'staff' ? 'Administrator?' : 'Maintenance staff?'}{' '}
            <Link
              to={portal === 'staff' ? '/admin/login' : '/staff/login'}
              className="font-semibold text-[#22D3EE] underline-offset-4 transition-colors hover:text-[#67E8F9] hover:underline focus-visible:underline focus-visible:outline-none"
            >
              {portal === 'staff' ? 'Open the admin portal' : 'Open the staff portal'}
            </Link>
          </p>
        </div>
      }
    >
      <div className="space-y-5">
        {!isFirebaseConfigured ? (
          <p
            role="status"
            className="rounded-xl border border-amber-400/35 bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-200"
          >
            Firebase is not configured yet. Add the <code>VITE_FIREBASE_*</code>{' '}
            values to <code>frontend/.env</code> and restart the dev server.
          </p>
        ) : null}

        <form className="space-y-5" onSubmit={handleEmailSubmit} noValidate>
          <div className="space-y-2">
            <label
              htmlFor={`${portal}-email`}
              className="text-sm font-medium text-[#F8FAFC]"
            >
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
                className="h-11 rounded-xl border-[#3A4A67] bg-[#151F35] pl-10 text-[#F8FAFC] shadow-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-[#A7B4CA]/65 focus-visible:border-[#22D3EE] focus-visible:bg-[#151F35] focus-visible:ring-3 focus-visible:ring-[#22D3EE]/20"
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
              <span className="pointer-events-none absolute inset-y-0 left-0 flex w-10 items-center justify-center text-[#A7B4CA]">
                <Mail className="size-4" />
              </span>
            </div>
            {errors.email ? (
              <p id={`${portal}-email-error`} className="text-xs font-medium text-[#F87171]">
                {errors.email}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label
              htmlFor={`${portal}-password`}
              className="text-sm font-medium text-[#F8FAFC]"
            >
              Password
            </label>
            <PasswordInput
              id={`${portal}-password`}
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              className="h-11 rounded-xl border-[#3A4A67] bg-[#151F35] text-[#F8FAFC] shadow-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-[#A7B4CA]/65 focus-visible:border-[#22D3EE] focus-visible:bg-[#151F35] focus-visible:ring-3 focus-visible:ring-[#22D3EE]/20"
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
                className="text-xs font-medium text-[#F87171]"
              >
                {errors.password}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#A7B4CA]">
              <input
                type="checkbox"
                name="remember"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
                className="size-4 rounded border-[#3A4A67] bg-[#151F35] accent-[#4338CA] focus-visible:ring-2 focus-visible:ring-[#22D3EE]/40"
              />
              Keep me signed in
            </label>
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={resetLoading}
              className="text-xs font-medium text-[#22D3EE] underline-offset-4 transition-colors hover:text-[#67E8F9] hover:underline focus-visible:underline focus-visible:outline-none disabled:opacity-60"
            >
              {resetLoading ? 'Sending reset email…' : 'Forgot password?'}
            </button>
          </div>

          {notice ? (
            <p
              role="status"
              className="rounded-xl border border-[#22C55E]/35 bg-[#22C55E]/10 p-3 text-xs leading-relaxed text-[#22C55E]"
            >
              {notice}
            </p>
          ) : null}

          {apiError ? (
            <p
              role="alert"
              className="rounded-xl border border-[#F87171]/35 bg-[#F87171]/10 p-3 text-xs leading-relaxed text-[#F87171]"
            >
              {apiError}
            </p>
          ) : null}

          <Button
            type="submit"
            className="h-11 w-full rounded-xl bg-[#4338CA] text-sm font-semibold text-[#F8FAFC] shadow-[0_10px_24px_-8px_rgba(67,56,202,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#5145E5] hover:shadow-[0_14px_28px_-8px_rgba(81,69,229,0.6)] focus-visible:ring-3 focus-visible:ring-[#22D3EE]/35 disabled:translate-y-0"
            disabled={busy || !isFirebaseConfigured}
          >
            {emailLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <LogIn className="size-4" />
            )}
            {emailLoading ? 'Signing in…' : 'Sign in with email'}
          </Button>
        </form>

        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-[#34445F]" aria-hidden="true" />
          <span className="text-[0.65rem] font-semibold tracking-[0.14em] text-[#A7B4CA] uppercase">
            or continue with google
          </span>
          <span className="h-px flex-1 bg-[#34445F]" aria-hidden="true" />
        </div>

        <Button
          type="button"
          variant="outline"
          className="h-11 w-full rounded-xl border-[#3A4A67] bg-[#202F4B] text-sm font-semibold text-[#F8FAFC] shadow-xs transition-colors hover:border-[#22D3EE]/60 hover:bg-[#151F35] hover:text-[#F8FAFC]"
          onClick={handleGoogle}
          disabled={busy || !isFirebaseConfigured}
        >
          {googleLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <GoogleMark />
          )}
          {googleLoading ? 'Connecting to Google…' : 'Continue with Google'}
        </Button>

        <div className="flex items-start gap-2.5 rounded-xl border border-[#34445F] bg-[#202F4B] p-3 text-xs leading-relaxed text-[#CBD5E1]">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#22D3EE]" />
          <p>
            Access is limited to accounts authorized by the CampusFix
            administrator. Google sign-in proves your identity but never grants
            a role by itself.
          </p>
        </div>

        <p className="flex items-center justify-center gap-1.5 text-center text-[0.7rem] text-[#A7B4CA]">
          <KeyRound className="size-3.5 text-[#8B5CF6]" />
          Password recovery is handled securely by Firebase.
        </p>
      </div>
    </FloatingAuthCard>
  )
}
