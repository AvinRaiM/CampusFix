import { useState } from 'react'
import type { FormEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import { CheckCircle2, GraduationCap, ShieldCheck, UserPlus, Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'
import AuthLayout from '@/components/AuthLayout'
import PasswordInput from '@/components/PasswordInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type RoleOption = {
  value: 'student' | 'staff' | 'admin'
  label: string
  description: string
  icon: LucideIcon
}

const roles: RoleOption[] = [
  {
    value: 'student',
    label: 'Student',
    description: 'Report and track issues',
    icon: GraduationCap,
  },
  {
    value: 'staff',
    label: 'Maintenance staff',
    description: 'Work assigned tickets',
    icon: Wrench,
  },
  {
    value: 'admin',
    label: 'Administrator',
    description: 'Oversee campus operations',
    icon: ShieldCheck,
  },
]

export default function Register() {
  const [role, setRole] = useState<RoleOption['value']>('student')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
  }

  return (
    <AuthLayout
      eyebrow="Create account"
      title="Join CampusFix"
      description="Choose the role that matches how you use campus services. You can change it later."
      footer={
        <p>
          Already registered?{' '}
          <Link
            to="/login"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">
              Full name
            </label>
            <Input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Alex Johnson"
              className="h-9"
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">
              Campus email
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@campus.edu"
              className="h-9"
              required
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              placeholder="Create a password"
              className="h-9"
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="confirm-password" className="text-sm font-medium">
              Confirm password
            </label>
            <PasswordInput
              id="confirm-password"
              name="confirm-password"
              autoComplete="new-password"
              placeholder="Repeat password"
              className="h-9"
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">I am a</p>
          <div
            className="grid gap-2 sm:grid-cols-3"
            role="group"
            aria-label="Account role"
          >
            {roles.map((option) => {
              const Icon = option.icon
              const selected = role === option.value

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRole(option.value)}
                  aria-pressed={selected}
                  className={cn(
                    'rounded-lg border p-2.5 text-left transition-all duration-150',
                    selected
                      ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                      : 'border-border hover:border-primary/40 hover:bg-muted/40',
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    <Icon
                      className={cn(
                        'size-4',
                        selected ? 'text-primary' : 'text-muted-foreground',
                      )}
                    />
                    <span className="text-xs font-medium">{option.label}</span>
                    {selected ? (
                      <CheckCircle2 className="ml-auto size-3.5 text-primary" />
                    ) : null}
                  </span>
                  <span className="mt-1 block text-[0.7rem] leading-snug text-muted-foreground">
                    {option.description}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <label className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
          <input
            type="checkbox"
            name="terms"
            className="mt-0.5 size-4 rounded border-input accent-primary"
            required
          />
          <span>
            I agree to the campus acceptable-use policy. This demo does not
            store the information entered here.
          </span>
        </label>

        <Button type="submit" className="h-10 w-full">
          <UserPlus />
          Create account
        </Button>

        <p className="rounded-lg border border-dashed bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
          Registration is UI-only for now. Accounts and role-based access arrive
          with backend integration.
        </p>
      </form>
    </AuthLayout>
  )
}
