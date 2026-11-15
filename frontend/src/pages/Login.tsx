import type { FormEvent } from 'react'
import { LogIn } from 'lucide-react'
import { Link } from 'react-router-dom'
import AuthLayout from '@/components/AuthLayout'
import PasswordInput from '@/components/PasswordInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function Login() {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
  }

  return (
    <AuthLayout
      eyebrow="Sign in"
      title="Welcome back"
      description="Sign in to follow your reports, manage assigned work, or review campus operations."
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
      <form className="space-y-4" onSubmit={handleSubmit}>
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

        <div className="space-y-2">
          <label htmlFor="password" className="text-sm font-medium">
            Password
          </label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            className="h-9"
            required
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              name="remember"
              defaultChecked
              className="size-4 rounded border-input accent-primary"
            />
            Remember me
          </label>
          <span className="text-xs font-medium text-primary">
            Forgot password?
          </span>
        </div>

        <Button type="submit" className="h-10 w-full">
          <LogIn />
          Sign in
        </Button>

        <p className="rounded-lg border border-dashed bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
          Authentication is not wired up yet. This form is UI-only — any email
          and password combination is accepted visually.
        </p>
      </form>
    </AuthLayout>
  )
}
