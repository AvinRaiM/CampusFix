/**
 * Canonical enum values used throughout the backend, plus the mapping between
 * database values and the display strings the frontend already uses.
 *
 * The database stores SCREAMING_SNAKE_CASE identifiers because Prisma enum
 * members cannot contain spaces or slashes. The API converts them, e.g.
 *   IT_NETWORK  <->  "IT / Network"
 *   IN_PROGRESS <->  "In progress"
 */

export const ROLES = ['STUDENT', 'STAFF', 'ADMIN'] as const
export type AppRole = (typeof ROLES)[number]

export const ISSUE_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED'] as const
export type AppIssueStatus = (typeof ISSUE_STATUSES)[number]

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
] as const
export type AppEventType = (typeof EVENT_TYPES)[number]

/* -------------------------------------------------------------------------- */
/* Database value -> frontend display string                                   */
/* -------------------------------------------------------------------------- */

export type UiIssueStatus = 'Open' | 'In progress' | 'Resolved'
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
  RESOLVED: 'Resolved',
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

/**
 * Request bodies may arrive as database identifiers ("IN_PROGRESS"), display
 * labels ("In progress") or lowercase variants ("in-progress"). Normalising
 * here keeps the future frontend integration friction-free.
 */
function normalise(value: string): string {
  return value.trim().toUpperCase().replace(/[\s/-]+/g, '_')
}

function lookup<T extends string>(
  values: readonly T[],
  aliases: Record<string, T>,
  input: string,
): T | null {
  const key = normalise(input)
  if ((values as readonly string[]).includes(key)) return key as T
  return aliases[key] ?? null
}

export function parseIssueStatus(input: string): AppIssueStatus | null {
  return lookup<AppIssueStatus>(ISSUE_STATUSES, {}, input)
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
