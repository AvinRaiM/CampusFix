import type { NextFunction, Request, RequestHandler, Response } from 'express'
import { prisma } from '../config/database'
import { ApiError } from '../lib/api-error'
import { verifyAuthToken } from '../lib/jwt'
import type { AppRole } from '../lib/enums'

/**
 * Verifies the Bearer token, then re-loads the user from the database.
 *
 * Re-reading the user on every request means a deactivated account loses
 * access immediately and a role change takes effect without waiting for the
 * token to expire. The token itself only carries the user id and role.
 */
export const authenticate: RequestHandler = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const header = req.headers.authorization
    if (!header || !header.startsWith('Bearer ')) {
      throw ApiError.unauthorized('A Bearer token is required')
    }

    const token = header.slice('Bearer '.length).trim()
    if (!token) throw ApiError.unauthorized('A Bearer token is required')

    const payload = verifyAuthToken(token)

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        usn: true,
        fullName: true,
        role: true,
        teamId: true,
        isActive: true,
      },
    })

    if (!user || !user.isActive) {
      throw ApiError.unauthorized('This account is inactive or no longer exists')
    }

    req.user = {
      id: user.id,
      // Students have a USN instead of an email/full name. These fields are
      // only used for audit labels, so fall back to the USN when needed.
      email: user.email ?? '',
      fullName: user.fullName ?? user.usn ?? 'CampusFix user',
      role: user.role,
      teamId: user.teamId,
    }

    next()
  } catch (error) {
    next(error)
  }
}

/** Restricts a route to one or more roles. Use after `authenticate`. */
export function requireRole(...roles: AppRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(ApiError.unauthorized())
      return
    }

    if (!roles.includes(req.user.role)) {
      next(
        ApiError.forbidden(
          'Your account role does not have permission to perform this action',
        ),
      )
      return
    }

    next()
  }
}
