import { z } from 'zod'
import {
  booleanField,
  emailField,
  fullNameField,
  paginationFields,
  passwordField,
  roleField,
} from './common.schema'

const teamIdField = z.uuid('Enter a valid team id')

export const createUserSchema = z.object({
  fullName: fullNameField,
  email: emailField,
  password: passwordField,
  role: roleField,
  teamId: teamIdField.nullable().optional(),
})

export const updateUserSchema = z
  .object({
    fullName: fullNameField.optional(),
    role: roleField.optional(),
    teamId: teamIdField.nullable().optional(),
    isActive: booleanField.optional(),
    password: passwordField.optional(),
  })
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    { message: 'Provide at least one field to update' },
  )

export const listUsersQuerySchema = z.object({
  role: roleField.optional(),
  teamId: teamIdField.optional(),
  isActive: booleanField.optional(),
  q: z.string().trim().max(120).optional(),
  ...paginationFields,
})

export const userIdParamSchema = z.object({
  id: z.uuid('Enter a valid user id'),
})

export const createTeamSchema = z.object({
  name: z.string().trim().min(2, 'Team name is required').max(80),
  shortName: z.string().trim().min(2, 'Short name is required').max(40),
  capacity: z.coerce.number().int().min(1).max(100).default(6),
})

export const teamIdParamSchema = z.object({
  id: z.uuid('Enter a valid team id'),
})

export const updateTeamSchema = z
  .object({
    name: z.string().trim().min(2, 'Team name is required').max(80).optional(),
    shortName: z.string().trim().min(2, 'Short name is required').max(40).optional(),
    capacity: z.coerce.number().int().min(1).max(100).optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.shortName !== undefined ||
      data.capacity !== undefined ||
      data.isActive !== undefined,
    { message: 'Provide at least one field to update' },
  )

export type CreateUserInput = z.infer<typeof createUserSchema>
export type UpdateUserInput = z.infer<typeof updateUserSchema>
export type ListUsersInput = z.infer<typeof listUsersQuerySchema>
export type CreateTeamInput = z.infer<typeof createTeamSchema>
export type UpdateTeamInput = z.infer<typeof updateTeamSchema>
