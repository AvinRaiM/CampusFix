import type { Request, Response } from 'express'
import * as authService from '../services/authService'
import type {
  ChangePasswordInput,
  FirebaseLoginInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from '../validators/auth.schema'

/** POST /api/auth/register — always creates a STUDENT account. */
export async function register(req: Request, res: Response): Promise<void> {
  const result = await authService.register(req.body as RegisterInput)
  res.status(201).json({ data: result })
}

/** POST /api/auth/login */
export async function login(req: Request, res: Response): Promise<void> {
  const result = await authService.login(req.body as LoginInput)
  res.json({ data: result })
}

/**
 * POST /api/auth/firebase — staff/admin portal sign-in.
 * Accepts a Firebase ID token and issues the normal CampusFix JWT.
 */
export async function firebaseLogin(
  req: Request,
  res: Response,
): Promise<void> {
  const result = await authService.firebaseLogin(
    req.body as FirebaseLoginInput,
  )
  res.json({ data: result })
}

/** GET /api/auth/me */
export async function me(req: Request, res: Response): Promise<void> {
  const user = await authService.getProfile(req.user!.id)
  res.json({ data: user })
}

/** PATCH /api/auth/me */
export async function updateMe(req: Request, res: Response): Promise<void> {
  const user = await authService.updateProfile(
    req.user!.id,
    req.body as UpdateProfileInput,
  )
  res.json({ data: user })
}

/** POST /api/auth/change-password */
export async function changePassword(
  req: Request,
  res: Response,
): Promise<void> {
  await authService.changePassword(
    req.user!.id,
    req.body as ChangePasswordInput,
  )
  res.json({ data: { message: 'Password updated successfully' } })
}
