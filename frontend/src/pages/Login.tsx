import { useState } from 'react'
import type { FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '@/components/AuthLayout'
import PasswordInput from '@/components/PasswordInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/context/AuthContext'
import { homeForRole } from '@/lib/roles'
import { isValidUsn, normalizeUsn } from '@/lib/usn'
import { ApiError } from '@/services/api'

type LoginErrors = {
  identifier?: string
  password?: string
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState<LoginErrors>({})
  const [apiError, setApiError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [resetNotice, setResetNotice] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setApiError(null)

    const nextErrors: LoginErrors = {}
    const trimmedIdentifier = identifier.trim()

    if (!trimmedIdentifier) {
      nextErrors.identifier = 'Enter your Student USN or staff email.'
    } else if (trimmedIdentifier.includes('@')) {
      if (!emailPattern.test(trimmedIdentifier)) {
        nextErrors.identifier = 'Enter a valid email address.'
      }
    } else if (!isValidUsn(trimmedIdentifier)) {
      nextErrors.identifier =
        'Enter a valid Student USN, for example 4AL23CS000.'
    }

    if (!password) nextErrors.password = 'Enter your password.'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const normalizedIdentifier = trimmedIdentifier.includes('@')
      ? trimmedIdentifier.toLowerCase()
      : normalizeUsn(trimmedIdentifier)

    try {
      setSubmitting(true)
      const user = await login(
        { identifier: normalizedIdentifier, password },
        remember,
      )

      const state = location.state as { from?: { pathname?: string } } | null
      const requestedPath = state?.from?.pathname
      const target =
        requestedPath &&
        requestedPath !== '/login' &&
        requestedPath !== '/register'
          ? requestedPath
          : homeForRole(user.role)

      navigate(target, { replace: true })
    } catch (error) {
      setApiError(
        error instanceof ApiError
          ? error.message
          : 'Unable to sign in right now. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Sign in"
      title="Welcome back"
      description="Students sign in with their Student USN. Staff and administrators continue to use their campus email."
      footer={
        <p>
          New to CampusFix?{' '}
          <Link
            to="/register"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <div className="space-y-2">
          <label htmlFor="identifier" className="text-sm font-medium">
            Student USN or staff email
          </label>
          <Input
            id="identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            placeholder="4AL23CS000 or you@campus.edu"
            className="h-10"
            value={identifier}
            spellCheck={false}
            maxLength={254}
            onChange={(event) => {
              setIdentifier(event.target.value)
              if (errors.identifier) {
                setErrors((current) => ({
                  ...current,
                  identifier: undefined,
                }))
              }
            }}
            aria-invalid={Boolean(errors.identifier)}
            aria-describedby={
              errors.identifier ? 'identifier-error' : 'identifier-hint'
            }
            required
          />
          {errors.identifier ? (
            <p id="identifier-error" className="text-xs text-destructive">
              {errors.identifier}
            </p>
          ) : (
            <p id="identifier-hint" className="text-xs text-muted-foreground">
              Use the USN you registered with, or your staff email address.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="password" className="text-sm font-medium">
            Password
          </label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            className="h-10"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              if (errors.password) {
                setErrors((current) => ({ ...current, password: undefined }))
              }
            }}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'password-error' : undefined}
            required
          />
          {errors.password ? (
            <p id="password-error" className="text-xs text-destructive">
              {errors.password}
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              name="remember"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="size-4 rounded border-input accent-primary"
            />
            Remember me
          </label>
          <button
            type="button"
            onClick={() => setResetNotice(true)}
            className="text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
          >
            Forgot password?
          </button>
        </div>

        {resetNotice ? (
          <p
            role="status"
            className="rounded-xl border border-sky-100 bg-sky-50/70 p-3 text-xs leading-relaxed text-slate-600"
          >
            Password reset is not available yet. Contact the campus IT desk for
            help restoring access.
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
          className="h-11 w-full rounded-xl font-semibold shadow-sm shadow-primary/20"
          disabled={submitting}
        >
          {submitting ? <Loader2 className="animate-spin" /> : null}
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>

        <p className="rounded-xl border border-sky-100 bg-sky-50/70 p-3 text-xs leading-relaxed text-slate-600">
          Sessions are secured with a JSON Web Token. Leave “Remember me”
          unchecked to keep your session limited to this browser tab.
        </p>
      </form>
    </AuthLayout>
  )
}
