import { z } from 'zod'
import { passwordField, usnField } from './common.schema'

export const registerSchema = z.object({
  usn: usnField,
  password: passwordField,
})

export const loginSchema = z.object({
  // Students enter their USN; staff and administrators enter their email.
  identifier: z
    .string()
    .trim()
    .min(1, 'Enter your Student USN or staff email')
    .max(254, 'Sign-in identifier is too long'),
  password: z.string().min(1, 'Password is required').max(72),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
