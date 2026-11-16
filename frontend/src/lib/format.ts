/** Small display helpers shared by the authenticated pages. */

import type { ApiUser } from '@/lib/api-types'

/** Students show their USN; staff and admins show their email. */
export function getAccountIdentifier(
  user: Pick<ApiUser, 'usn' | 'email'>,
): string {
  return user.usn ?? user.email ?? 'CampusFix account'
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)

  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()

  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase()
}

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** "Nov 15, 2026" */
export function formatDate(value: string | null | undefined): string {
  const date = parseDate(value)
  if (!date) return '—'

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

/** "Nov 15, 14:30" */
export function formatDateTime(value: string | null | undefined): string {
  const date = parseDate(value)
  if (!date) return '—'

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}
