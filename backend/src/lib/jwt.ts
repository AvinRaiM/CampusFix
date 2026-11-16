import jwt from 'jsonwebtoken'
import type { SignOptions } from 'jsonwebtoken'
import { env } from '../config/env'
import { ApiError } from './api-error'
import type { AppRole } from './enums'

export type AuthTokenPayload = {
  sub: string
  role: AppRole
}

/**
 * Signs a short-lived access token. Only the user id and role are embedded;
 * the authentication middleware re-reads the user from the database so a
 * deactivated account or a role change takes effect immediately.
 *
 * `jsonwebtoken` is a CommonJS package, so it is imported as a default and its
 * functions are accessed through the object. Named imports (import { sign })
 * type-check but fail at runtime under Node's ESM loader.
 */
export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    issuer: 'campusfix-api',
    audience: 'campusfix-client',
  })
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      issuer: 'campusfix-api',
      audience: 'campusfix-client',
    })

    if (typeof decoded === 'string' || typeof decoded.sub !== 'string') {
      throw ApiError.unauthorized('Session token is invalid')
    }

    return { sub: decoded.sub, role: decoded.role as AppRole }
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw ApiError.unauthorized('Session token is invalid or has expired')
  }
}
