import { useState } from 'react'
import type { FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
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

export default function StudentLogin() {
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
      nextErrors.identifier = 'Enter your Student USN.'
    } else if (!isValidUsn(trimmedIdentifier)) {
      nextErrors.identifier =
        'Enter a valid Student USN, for example 4AL23CS000.'
    }

    if (!password) nextErrors.password = 'Enter your password.'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const normalizedIdentifier = normalizeUsn(trimmedIdentifier)

    try {
      setSubmitting(true)
      const user = await login(
        { identifier: normalizedIdentifier, password },
        remember,
      )

      const state = location.state as { from?: { pathname?: string } } | null
      const requestedPath = state?.from?.pathname
      const studentLoginPaths = new Set([
        '/login',
        '/student/login',
        '/register',
      ])
      const target =
        requestedPath && !studentLoginPaths.has(requestedPath)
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
      eyebrow="Student portal"
      title="Student sign in"
      description="Use the Student USN you registered with to report issues and track every ticket."
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <div className="space-y-2">
          <label htmlFor="identifier" className="text-sm font-medium">
            Student USN
          </label>
          <Input
            id="identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            placeholder="4AL23CS000"
            className="cf-input h-10 font-mono uppercase"
            value={identifier}
            spellCheck={false}
            maxLength={20}
            onChange={(event) => {
              setIdentifier(
                event.target.value.replace(/\s+/g, '').toUpperCase(),
              )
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
              Use the USN you registered with, for example 4AL23CS000.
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
            className="cf-input h-10"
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
            className="rounded-xl border border-slate-200 bg-[#F7F8FC] p-3 text-xs leading-relaxed text-slate-600"
          >
            Student password recovery is handled by the campus IT desk.
            Contact them for help restoring access.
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
          disabled={submitting}
        >
          {submitting ? <Loader2 className="animate-spin" /> : null}
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthLayout>
  )
}
