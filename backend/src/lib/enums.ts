/**
 * Canonical enum values used throughout the backend, plus the mapping between
 * database values and the display strings the frontend uses.
 */

export const ROLES = ['STUDENT', 'STAFF', 'ADMIN'] as const
export type AppRole = (typeof ROLES)[number]

export const ISSUE_STATUSES = [
  'OPEN',
  'IN_PROGRESS',
  'AWAITING_CONFIRMATION',
  'REOPENED',
  'CLOSED',
  'RESOLVED',
] as const
export type AppIssueStatus = (typeof ISSUE_STATUSES)[number]

export const VERIFICATION_STATUSES = [
  'NONE',
  'PENDING',
  'CONFIRMED',
  'REJECTED',
] as const
export type AppVerificationStatus = (typeof VERIFICATION_STATUSES)[number]

export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const
export type AppPriority = (typeof PRIORITIES)[number]

export const CATEGORIES = [
  'ELECTRICAL',
  'PLUMBING',
  'FURNITURE',
  'CLEANLINESS',
  'IT_NETWORK',
  'OTHER',
] as const
export type AppCategory = (typeof CATEGORIES)[number]

export const EVENT_TYPES = [
  'REPORTED',
  'ASSIGNED',
  'STATUS_CHANGED',
  'PRIORITY_CHANGED',
  'COMMENTED',
  'REOPENED',
  'STUDENT_CONFIRMED',
] as const
export type AppEventType = (typeof EVENT_TYPES)[number]

/* -------------------------------------------------------------------------- */
/* Database value -> frontend display string                                   */
/* -------------------------------------------------------------------------- */

export type UiIssueStatus =
  | 'Open'
  | 'In progress'
  | 'Awaiting Student Confirmation'
  | 'Reopened'
  | 'Closed'

export type UiVerificationStatus = 'None' | 'Pending' | 'Confirmed' | 'Rejected'

export type UiPriority = 'Low' | 'Medium' | 'High' | 'Urgent'
export type UiCategory =
  | 'Electrical'
  | 'Plumbing'
  | 'Furniture'
  | 'Cleanliness'
  | 'IT / Network'
  | 'Other'
export type UiRole = 'student' | 'staff' | 'admin'

export const STATUS_TO_UI: Record<AppIssueStatus, UiIssueStatus> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In progress',
  AWAITING_CONFIRMATION: 'Awaiting Student Confirmation',
  REOPENED: 'Reopened',
  CLOSED: 'Closed',
  RESOLVED: 'Closed',
}

export const VERIFICATION_TO_UI: Record<
  AppVerificationStatus,
  UiVerificationStatus
> = {
  NONE: 'None',
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  REJECTED: 'Rejected',
}

export const PRIORITY_TO_UI: Record<AppPriority, UiPriority> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
}

export const CATEGORY_TO_UI: Record<AppCategory, UiCategory> = {
  ELECTRICAL: 'Electrical',
  PLUMBING: 'Plumbing',
  FURNITURE: 'Furniture',
  CLEANLINESS: 'Cleanliness',
  IT_NETWORK: 'IT / Network',
  OTHER: 'Other',
}

export const ROLE_TO_UI: Record<AppRole, UiRole> = {
  STUDENT: 'student',
  STAFF: 'staff',
  ADMIN: 'admin',
}

/* -------------------------------------------------------------------------- */
/* Forgiving input normalisation                                               */
/* -------------------------------------------------------------------------- */

function normalise(value: string): string {
  return value.trim().toUpperCase().replace(/[\s/-]+/g, '_')
}

function lookup<T extends string>(
  values: readonly T[],
  aliases: Record<string, T>,
  input: string,
): T | null {
  const key = normalise(input)
  if (key in aliases) return aliases[key]!
  if ((values as readonly string[]).includes(key)) return key as T
  return null
}

export function parseIssueStatus(input: string): AppIssueStatus | null {
  return lookup<AppIssueStatus>(
    ISSUE_STATUSES,
    {
      PENDING: 'OPEN',
      AWAITING_STUDENT_CONFIRMATION: 'AWAITING_CONFIRMATION',
      RESOLVED: 'AWAITING_CONFIRMATION',
    },
    input,
  )
}

export function parsePriority(input: string): AppPriority | null {
  return lookup<AppPriority>(PRIORITIES, {}, input)
}

export function parseCategory(input: string): AppCategory | null {
  return lookup<AppCategory>(CATEGORIES, { IT_NETWORK: 'IT_NETWORK' }, input)
}

export function parseRole(input: string): AppRole | null {
  return lookup<AppRole>(ROLES, {}, input)
}
