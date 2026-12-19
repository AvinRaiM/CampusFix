import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  ShieldCheck,
  User as UserIcon,
  Users,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '@/components/PageHeader'
import PasswordInput from '@/components/PasswordInput'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/context/AuthContext'
import { formatDateTime, getAccountIdentifier, getInitials } from '@/lib/format'
import { roleLabel } from '@/lib/roles'
import { ApiError, api } from '@/services/api'

export default function ProfileSettings() {
  const { user, setUserProfile, logout } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null)

  if (!user) return null

  const handleProfileSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setProfileError(null)
    setProfileSuccess(null)

    const trimmedName = fullName.trim()
    const trimmedEmail = email.trim()

    if (trimmedName.length > 0 && trimmedName.length < 2) {
      setProfileError('Full name must be at least 2 characters.')
      return
    }

    setProfileSaving(true)
    try {
      const payload: { fullName?: string | null; email?: string | null } = {
        fullName: trimmedName.length > 0 ? trimmedName : null,
      }
      if (user.role === 'student') {
        payload.email = trimmedEmail.length > 0 ? trimmedEmail : null
      }

      const updated = await api.updateProfile(payload)
      setUserProfile(updated)
      setFullName(updated.fullName ?? '')
      setEmail(updated.email ?? '')
      setProfileSuccess('Profile details updated.')
    } catch (error) {
      setProfileError(
        error instanceof ApiError
          ? error.message
          : 'Could not update your profile. Please try again.',
      )
    } finally {
      setProfileSaving(false)
    }
  }

  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setPasswordError(null)
    setPasswordSuccess(null)

    if (!currentPassword) {
      setPasswordError('Enter your current password.')
      return
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.')
      return
    }
    if (newPassword === currentPassword) {
      setPasswordError('New password must be different from your current password.')
      return
    }

    setPasswordSaving(true)
    try {
      const res = await api.changePassword({
        currentPassword,
        newPassword,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordSuccess(res.message || 'Password updated successfully.')
    } catch (error) {
      setPasswordError(
        error instanceof ApiError
          ? error.message
          : 'Could not update your password. Please try again.',
      )
    } finally {
      setPasswordSaving(false)
    }
  }

  const handleSignOut = () => {
    const loginPath =
      user.role === 'admin'
        ? '/admin/login'
        : user.role === 'staff'
          ? '/staff/login'
          : '/student/login'

    logout()
    navigate(loginPath, { replace: true })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Profile & settings"
        description="Manage your CampusFix profile details, notification email, and account security."
        demo={false}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-6">
          <Card className="rounded-3xl border-[#34445F] bg-[#1C2942] shadow-[0_12px_32px_-16px_rgba(0,0,0,0.45)]">
            <CardHeader>
              <div className="flex items-center gap-3.5">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 via-blue-600 to-violet-600 text-sm font-bold text-white shadow-sm shadow-blue-600/20">
                  {getInitials(user.displayName)}
                </span>
                <div className="min-w-0">
                  <CardTitle className="truncate text-lg text-[#F8FAFC]">
                    {user.displayName}
                  </CardTitle>
                  <CardDescription className="truncate text-[#94A3B8]">
                    {getAccountIdentifier(user)}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-xl border border-[#34445F] bg-[#202F4B]/85 px-3.5 py-2.5">
                <span className="flex items-center gap-2 text-[#A7B4CA]">
                  <ShieldCheck className="size-4 text-primary" />
                  Portal role
                </span>
                <Badge variant="outline" className="border-cyan-200 bg-cyan-50/70 text-primary">
                  {roleLabel(user.role)}
                </Badge>
              </div>

              {user.usn ? (
                <div className="flex items-center justify-between rounded-xl border border-[#34445F] bg-[#202F4B]/85 px-3.5 py-2.5">
                  <span className="text-[#A7B4CA]">Student USN</span>
                  <span className="font-mono text-xs font-semibold text-[#F8FAFC]">
                    {user.usn}
                  </span>
                </div>
              ) : null}

              {user.team ? (
                <div className="flex items-center justify-between rounded-xl border border-[#34445F] bg-[#202F4B]/85 px-3.5 py-2.5">
                  <span className="flex items-center gap-2 text-[#A7B4CA]">
                    <Users className="size-4 text-primary" />
                    Assigned team
                  </span>
                  <span className="font-medium text-[#F8FAFC]">
                    {user.team.name}
                  </span>
                </div>
              ) : null}

              <div className="flex items-center justify-between rounded-xl border border-[#34445F] bg-[#202F4B]/85 px-3.5 py-2.5">
                <span className="text-[#A7B4CA]">Member since</span>
                <span className="text-xs font-medium text-[#F8FAFC]">
                  {formatDateTime(user.createdAt)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-[#34445F] bg-[#1C2942] shadow-[0_12px_32px_-16px_rgba(0,0,0,0.45)]">
            <CardHeader>
              <CardTitle className="text-base text-[#F8FAFC]">Session & sign out</CardTitle>
              <CardDescription>
                Your CampusFix session is stored locally and verified on every request.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                type="button"
                variant="outline"
                onClick={handleSignOut}
                className="w-full justify-center gap-2 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="size-4" />
                Sign out securely
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="rounded-3xl border-[#34445F] bg-[#1C2942] shadow-[0_12px_32px_-16px_rgba(0,0,0,0.45)]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-[#F8FAFC]">
                <UserIcon className="size-4 text-primary" />
                Profile details
              </CardTitle>
              <CardDescription>
                Update your display name{user.role === 'student' ? ' and optional email for status notifications' : ''}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="profile-fullname" className="text-xs font-medium text-[#CBD5E1]">
                    Full name
                  </label>
                  <Input
                    id="profile-fullname"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={user.role === 'student' ? 'e.g. Aarav Sharma' : 'Your full name'}
                    maxLength={120}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-email" className="flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1]">
                    <Mail className="size-3.5 text-slate-400" />
                    Email address
                  </label>
                  <Input
                    id="profile-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={user.role !== 'student'}
                    placeholder={user.role === 'student' ? 'Optional email for complaint updates' : ''}
                    maxLength={254}
                  />
                  {user.role !== 'student' ? (
                    <p className="text-[0.7rem] text-slate-500">
                      Staff and administrator email addresses are managed by an administrator.
                    </p>
                  ) : null}
                </div>

                {profileError ? (
                  <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <span>{profileError}</span>
                  </div>
                ) : null}

                {profileSuccess ? (
                  <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-700">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                    <span>{profileSuccess}</span>
                  </div>
                ) : null}

                <div className="flex justify-end">
                  <Button type="submit" disabled={profileSaving} className="cf-btn-primary">
                    {profileSaving ? <Loader2 className="size-4 animate-spin" /> : null}
                    Save profile
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-[#34445F] bg-[#1C2942] shadow-[0_12px_32px_-16px_rgba(0,0,0,0.45)]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-[#F8FAFC]">
                <KeyRound className="size-4 text-primary" />
                Change password
              </CardTitle>
              <CardDescription>
                Choose a strong password of at least 8 characters.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="current-password" className="text-xs font-medium text-[#CBD5E1]">
                    Current password
                  </label>
                  <PasswordInput
                    id="current-password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="new-password" className="text-xs font-medium text-[#CBD5E1]">
                      New password
                    </label>
                    <PasswordInput
                      id="new-password"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="confirm-password" className="text-xs font-medium text-[#CBD5E1]">
                      Confirm new password
                    </label>
                    <PasswordInput
                      id="confirm-password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                    />
                  </div>
                </div>

                {passwordError ? (
                  <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <span>{passwordError}</span>
                  </div>
                ) : null}

                {passwordSuccess ? (
                  <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-700">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                    <span>{passwordSuccess}</span>
                  </div>
                ) : null}

                <div className="flex justify-end">
                  <Button type="submit" disabled={passwordSaving} variant="outline">
                    {passwordSaving ? <Loader2 className="size-4 animate-spin" /> : null}
                    Update password
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
