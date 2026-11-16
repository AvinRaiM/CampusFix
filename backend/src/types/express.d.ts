import type { AppRole } from '../lib/enums'

export type AuthenticatedUser = {
  id: string
  email: string
  fullName: string
  role: AppRole
  teamId: string | null
}

declare global {
  namespace Express {
    interface Request {
      /** Populated by the `authenticate` middleware. */
      user?: AuthenticatedUser
      /** Populated by `validateQuery`; Express 5 makes req.query read-only. */
      validatedQuery?: unknown
      /** Populated by `validateParams`; keeps the original params untouched. */
      validatedParams?: unknown
    }
  }
}

export {}
