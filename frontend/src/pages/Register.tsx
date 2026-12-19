import { useState } from 'react'
import type { FormEvent } from 'react'
import { Loader2, UserPlus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import FloatingAuthCard from '@/components/FloatingAuthCard'
import PasswordInput from '@/components/PasswordInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/context/AuthContext'
import { homeForRole } from '@/lib/roles'
import { USN_PATTERN, normalizeUsn } from '@/lib/usn'
import { ApiError } from '@/services/api'

type RegisterForm = {
  usn: string
  email: string
  password: string
  confirmPassword: string
}

type RegisterErrors = Partial<Record<keyof RegisterForm, string>>

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState<RegisterForm>({
    usn: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState<RegisterErrors>({})
  const [apiError, setApiError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const updateField = (field: keyof RegisterForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      const next: RegisterErrors = { ...current }
      delete next[field]
      if (field === 'password') delete next.confirmPassword
      return next
    })
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setApiError(null)

    const nextErrors: RegisterErrors = {}
    const usn = normalizeUsn(form.usn)

    if (!usn) {
      nextErrors.usn = 'Enter your Student USN.'
    } else if (!USN_PATTERN.test(usn)) {
      nextErrors.usn =
        'Use 6–20 letters and numbers, for example 4AL23CS000.'
    }

    const email = form.email.trim().toLowerCase()
    if (email && !emailPattern.test(email)) {
      nextErrors.email = 'Enter a valid email address, or leave this blank.'
    }

    if (!form.password) {
      nextErrors.password = 'Create a password.'
    } else if (form.password.length < 8) {
      nextErrors.password = 'Use at least 8 characters.'
    } else if (form.password.length > 72) {
      nextErrors.password = 'Use at most 72 characters.'
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = 'Confirm your password.'
    } else if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    try {
      setSubmitting(true)
      const user = await register({
        usn,
        password: form.password,
        ...(email ? { email } : {}),
      })
      navigate(homeForRole(user.role), { replace: true })
    } catch (error) {
      setApiError(
        error instanceof ApiError
          ? error.message
          : 'Unable to create your account right now. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <FloatingAuthCard
      portalLabel="Student registration"
      title="Create your student account"
      description="Register with your Student USN to report issues and follow every ticket from assignment to resolution."
      footer={
        <p>
          Already registered?{' '}
          <Link
            to="/student/login"
            className="font-semibold text-[#22D3EE] underline-offset-4 transition-colors hover:text-[#67E8F9] hover:underline focus-visible:underline focus-visible:outline-none"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <div className="space-y-2">
          <label htmlFor="usn" className="text-sm font-medium text-[#F8FAFC]">
            Student USN
          </label>
          <Input
            id="usn"
            name="usn"
            type="text"
            autoComplete="username"
            placeholder="4AL23CS000"
            className="h-11 rounded-xl border-[#3A4A67] bg-[#151F35] font-mono text-[#F8FAFC] uppercase shadow-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-[#A7B4CA]/65 focus-visible:border-[#22D3EE] focus-visible:bg-[#151F35] focus-visible:ring-3 focus-visible:ring-[#22D3EE]/20"
            value={form.usn}
            spellCheck={false}
            maxLength={20}
            onChange={(event) =>
              updateField(
                'usn',
                event.target.value.replace(/\s+/g, '').toUpperCase(),
              )
            }
            aria-invalid={Boolean(errors.usn)}
            aria-describedby={errors.usn ? 'usn-error' : 'usn-hint'}
            required
          />
          {errors.usn ? (
            <p id="usn-error" className="text-xs font-medium text-[#F87171]">
              {errors.usn}
            </p>
          ) : (
            <p id="usn-hint" className="text-xs text-[#A7B4CA]">
              Use the USN issued by your college, for example 4AL23CS000. This
              becomes your sign-in ID.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="register-email" className="text-sm font-medium text-[#F8FAFC]">
            Email address <span className="text-[#A7B4CA]">(optional)</span>
          </label>
          <Input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            className="h-11 rounded-xl border-[#3A4A67] bg-[#151F35] text-[#F8FAFC] shadow-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-[#A7B4CA]/65 focus-visible:border-[#22D3EE] focus-visible:bg-[#151F35] focus-visible:ring-3 focus-visible:ring-[#22D3EE]/20"
            value={form.email}
            maxLength={254}
            spellCheck={false}
            onChange={(event) => updateField('email', event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'register-email-error' : 'email-hint'}
          />
          {errors.email ? (
            <p id="register-email-error" className="text-xs font-medium text-[#F87171]">
              {errors.email}
            </p>
          ) : (
            <p id="email-hint" className="text-xs text-[#A7B4CA]">
              Add an email to receive a complaint confirmation and status
              updates. You can still register with only your USN.
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="register-password" className="text-sm font-medium text-[#F8FAFC]">
              Create Password
            </label>
            <PasswordInput
              id="register-password"
              name="password"
              autoComplete="new-password"
              placeholder="Create a password"
              className="h-11 rounded-xl border-[#3A4A67] bg-[#151F35] text-[#F8FAFC] shadow-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-[#A7B4CA]/65 focus-visible:border-[#22D3EE] focus-visible:bg-[#151F35] focus-visible:ring-3 focus-visible:ring-[#22D3EE]/20"
              value={form.password}
              onChange={(event) => updateField('password', event.target.value)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? 'register-password-error' : 'password-hint'
              }
              required
            />
            {errors.password ? (
              <p
                id="register-password-error"
                className="text-xs font-medium text-[#F87171]"
              >
                {errors.password}
              </p>
            ) : (
              <p id="password-hint" className="text-xs text-[#A7B4CA]">
                Use at least 8 characters.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="confirm-password"
              className="text-sm font-medium text-[#F8FAFC]"
            >
              Confirm Password
            </label>
            <PasswordInput
              id="confirm-password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Repeat your password"
              className="h-11 rounded-xl border-[#3A4A67] bg-[#151F35] text-[#F8FAFC] shadow-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-[#A7B4CA]/65 focus-visible:border-[#22D3EE] focus-visible:bg-[#151F35] focus-visible:ring-3 focus-visible:ring-[#22D3EE]/20"
              value={form.confirmPassword}
              onChange={(event) =>
                updateField('confirmPassword', event.target.value)
              }
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={
                errors.confirmPassword
                  ? 'confirm-password-error'
                  : undefined
              }
              required
            />
            {errors.confirmPassword ? (
              <p
                id="confirm-password-error"
                className="text-xs font-medium text-[#F87171]"
              >
                {errors.confirmPassword}
              </p>
            ) : null}
          </div>
        </div>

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
          disabled={submitting}
        >
          {submitting ? <Loader2 className="animate-spin" /> : <UserPlus />}
          {submitting ? 'Creating account…' : 'Register'}
        </Button>
      </form>
    </FloatingAuthCard>
  )
}
