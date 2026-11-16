import { z } from 'zod'
import {
  CATEGORIES,
  ISSUE_STATUSES,
  PRIORITIES,
  ROLES,
  parseCategory,
  parseIssueStatus,
  parsePriority,
  parseRole,
} from '../lib/enums'

/**
 * Shared validation fields.
 *
 * Enum fields accept either the database value ("IN_PROGRESS"), the display
 * label the interface uses ("In progress") or a lowercase variant
 * ("in-progress"). The forgiving parsers live in src/lib/enums.ts.
 */

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Email is required')
  .max(254, 'Email is too long')
  .email('Enter a valid email address')

/** Student USN: trimmed, uppercase, letters/digits only. */
export const usnField = z
  .string()
  .trim()
  .toUpperCase()
  .min(6, 'Student USN is required')
  .max(20, 'Student USN must be at most 20 characters')
  .regex(
    /^[A-Z0-9]+$/,
    'Student USN can only contain letters and numbers',
  )

/** bcrypt only uses the first 72 bytes, so longer passwords are rejected. */
export const passwordField = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')

export const fullNameField = z
  .string()
  .trim()
  .min(2, 'Full name must be at least 2 characters')
  .max(120, 'Full name is too long')

export const statusField = z.preprocess(
  (value) => (typeof value === 'string' ? (parseIssueStatus(value) ?? value) : value),
  z.enum(ISSUE_STATUSES),
)

export const priorityField = z.preprocess(
  (value) => (typeof value === 'string' ? (parsePriority(value) ?? value) : value),
  z.enum(PRIORITIES),
)

export const categoryField = z.preprocess(
  (value) => (typeof value === 'string' ? (parseCategory(value) ?? value) : value),
  z.enum(CATEGORIES),
)

export const roleField = z.preprocess(
  (value) => (typeof value === 'string' ? (parseRole(value) ?? value) : value),
  z.enum(ROLES),
)

/** Accepts true/false booleans and common string representations. */
export const booleanField = z.preprocess((value) => {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const normalised = value.trim().toLowerCase()
    if (['true', '1', 'yes', 'on'].includes(normalised)) return true
    if (['false', '0', 'no', 'off'].includes(normalised)) return false
  }
  return value
}, z.boolean())

export const paginationFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}

export const issueIdParamSchema = z.object({
  id: z.string().trim().min(1, 'An issue id or ticket code is required').max(64),
})

export const trackParamSchema = z.object({
  code: z.string().trim().min(1, 'A ticket code is required').max(20),
})
