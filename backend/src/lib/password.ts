import { compare, hash } from 'bcryptjs'
import { env } from '../config/env'

/**
 * Password hashing.
 *
 * bcrypt is deliberately used through the pure-JavaScript `bcryptjs`
 * implementation: it avoids native compilation on Windows and on very new Node
 * versions, while producing standard bcrypt hashes. Cost is configurable via
 * BCRYPT_ROUNDS (default 12).
 *
 * bcrypt only considers the first 72 bytes of a password, which is why the
 * validators cap password length at 72 characters.
 */
export function hashPassword(plainPassword: string): Promise<string> {
  return hash(plainPassword, env.BCRYPT_ROUNDS)
}

export function verifyPassword(plainPassword: string, passwordHash: string): Promise<boolean> {
  return compare(plainPassword, passwordHash)
}
