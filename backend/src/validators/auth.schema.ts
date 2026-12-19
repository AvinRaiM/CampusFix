import { z } from 'zod'
import { emailField, passwordField, usnField } from './common.schema'

export const registerSchema = z.object({
  usn: usnField,
  /**
   * Optional student email. Students can always register with only a USN; if
   * an email is supplied it is used for complaint confirmations and status
   * updates.
   */
  email: emailField.optional(),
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

/** A Firebase ID token plus the portal the user is attempting to enter. */
export const firebaseLoginSchema = z.object({
  idToken: z
    .string()
    .trim()
    .min(20, 'A Firebase ID token is required')
    .max(4096, 'Firebase ID token is too long'),
  portal: z.enum(['staff', 'admin'], {
    message: 'Choose the staff or admin portal',
  }),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type FirebaseLoginInput = z.infer<typeof firebaseLoginSchema>

export const updateProfileSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(120, 'Full name is too long')
      .nullable()
      .optional(),
    email: z
      .union([emailField, z.null()])
      .optional(),
  })
  .refine(
    (data) => data.fullName !== undefined || data.email !== undefined,
    { message: 'Provide at least one field to update' },
  )

export const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1, 'Current password is required')
    .max(72),
  newPassword: passwordField,
})

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
