import { z } from 'zod'
import {
  booleanField,
  categoryField,
  paginationFields,
  priorityField,
  statusField,
} from './common.schema'

const titleField = z
  .string()
  .trim()
  .min(3, 'Title must be at least 3 characters')
  .max(140, 'Title must be at most 140 characters')

const descriptionField = z
  .string()
  .trim()
  .min(10, 'Description must be at least 10 characters')
  .max(4000, 'Description must be at most 4000 characters')

const buildingField = z
  .string()
  .trim()
  .min(1, 'Building is required')
  .max(120, 'Building is too long')

const roomNumberField = z.string().trim().max(120, 'Room is too long')

const dueAtField = z.iso.datetime({
  message: 'Due date must be an ISO 8601 date-time',
})

export const listIssuesQuerySchema = z.object({
  status: statusField.optional(),
  priority: priorityField.optional(),
  category: categoryField.optional(),
  building: z.string().trim().max(120).optional(),
  teamId: z.uuid('Enter a valid team id').optional(),
  reportedById: z.uuid('Enter a valid user id').optional(),
  assignedToMe: booleanField.optional(),
  q: z.string().trim().max(120).optional(),
  sort: z.enum(['newest', 'oldest', 'priority', 'due']).default('newest'),
  ...paginationFields,
})

export const createIssueSchema = z.object({
  title: titleField,
  description: descriptionField,
  category: categoryField,
  priority: priorityField.default('MEDIUM'),
  building: buildingField,
  roomNumber: roomNumberField.optional(),
  dueAt: dueAtField.optional(),
})

export const updateIssueSchema = z
  .object({
    title: titleField.optional(),
    description: descriptionField.optional(),
    category: categoryField.optional(),
    priority: priorityField.optional(),
    status: statusField.optional(),
    building: buildingField.optional(),
    roomNumber: roomNumberField.nullable().optional(),
    dueAt: dueAtField.nullable().optional(),
  })
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    { message: 'Provide at least one field to update' },
  )

export const assignIssueSchema = z.object({
  teamId: z.uuid('Select a team to assign this issue to'),
  staffId: z.uuid('Enter a valid staff user id').nullable().optional(),
  note: z.string().trim().max(500, 'Note is too long').optional(),
  dueAt: dueAtField.nullable().optional(),
})

export const addCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(2000, 'Comment must be at most 2000 characters'),
  isInternal: booleanField.default(false),
})

export const verifyResolutionSchema = z.object({
  decision: z.enum(['FIXED', 'NOT_FIXED']),
  reason: z.string().trim().max(1000, 'Reason is too long').optional(),
})

export type ListIssuesInput = z.infer<typeof listIssuesQuerySchema>
export type CreateIssueInput = z.infer<typeof createIssueSchema>
export type UpdateIssueInput = z.infer<typeof updateIssueSchema>
export type AssignIssueInput = z.infer<typeof assignIssueSchema>
export type AddCommentInput = z.infer<typeof addCommentSchema>
export type VerifyResolutionInput = z.infer<typeof verifyResolutionSchema>
