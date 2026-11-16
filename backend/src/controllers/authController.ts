import type { Request, Response } from 'express'
import * as authService from '../services/authService'
import type { LoginInput, RegisterInput } from '../validators/auth.schema'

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

/** GET /api/auth/me */
export async function me(req: Request, res: Response): Promise<void> {
  const user = await authService.getProfile(req.user!.id)
  res.json({ data: user })
}
