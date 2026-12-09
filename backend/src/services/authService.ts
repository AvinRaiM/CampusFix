import { prisma } from '../config/database'
import { env } from '../config/env'
import { ApiError } from '../lib/api-error'
import { toUserDto } from '../lib/dto'
import type { UserDto } from '../lib/dto'
import {
  isFirebaseConfigured,
  rememberFirebaseIdentity,
  verifyFirebaseIdToken,
} from '../lib/firebaseAdmin'
import { signAuthToken } from '../lib/jwt'
import { hashPassword, verifyPassword } from '../lib/password'
import { normalizeUsn } from '../utils/usn'
import type {
  FirebaseLoginInput,
  LoginInput,
  RegisterInput,
} from '../validators/auth.schema'

export type AuthResult = {
  user: UserDto
  token: string
}

/**
 * Public registration always creates a STUDENT account. Staff and admin
 * accounts are created by an administrator through /api/users, which prevents
 * self-service privilege escalation.
 */
export async function register(input: RegisterInput): Promise<AuthResult> {
  const usn = normalizeUsn(input.usn)
  const email = input.email?.trim().toLowerCase() || null

  const existing = await prisma.user.findUnique({
    where: { usn },
    select: { id: true },
  })

  if (existing) {
    throw ApiError.conflict('An account with this USN already exists')
  }

  if (email) {
    const existingEmail = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    })

    if (existingEmail) {
      throw ApiError.conflict('An account with this email already exists')
    }
  }

  const passwordHash = await hashPassword(input.password)

  const user = await prisma.user.create({
    data: {
      usn,
      email,
      passwordHash,
      role: 'STUDENT',
    },
    include: { team: true },
  })

  return {
    user: toUserDto(user),
    token: signAuthToken({ sub: user.id, role: user.role }),
  }
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const identifier = input.identifier.trim()
  const isEmail = identifier.includes('@')

  const user = await prisma.user.findUnique({
    where: isEmail
      ? { email: identifier.toLowerCase() }
      : { usn: normalizeUsn(identifier) },
    include: { team: true },
  })

  // The same message is returned for an unknown identifier, a wrong password
  // and a deactivated account so the endpoint cannot be used to enumerate
  // users.
  const invalidCredentials = ApiError.unauthorized(
    'Invalid USN/email or password',
  )

  if (!user || !user.isActive) throw invalidCredentials

  const passwordMatches = await verifyPassword(input.password, user.passwordHash)
  if (!passwordMatches) throw invalidCredentials

  return {
    user: toUserDto(user),
    token: signAuthToken({ sub: user.id, role: user.role }),
  }
}

const PORTAL_NOT_AUTHORIZED =
  'This account is not authorized to access this portal. Contact the CampusFix administrator.'

/**
 * Staff/admin portal sign-in using a Firebase ID token.
 *
 * Firebase authenticates the person (Google or email/password). CampusFix then
 * maps the verified email to an existing database account and enforces the
 * role required by the portal. A role claimed by the client is never trusted.
 */
export async function firebaseLogin(
  input: FirebaseLoginInput,
): Promise<AuthResult> {
  if (!isFirebaseConfigured()) {
    throw new ApiError(
      503,
      'FIREBASE_NOT_CONFIGURED',
      'Firebase authentication is not configured on the server. Contact the CampusFix administrator.',
    )
  }

  let decoded

  try {
    decoded = await verifyFirebaseIdToken(input.idToken)
  } catch {
    throw new ApiError(
      401,
      'INVALID_FIREBASE_TOKEN',
      'Your authentication session is invalid or has expired. Please sign in again.',
    )
  }

  const email = decoded.email?.trim().toLowerCase()
  if (!email) {
    throw ApiError.forbidden(
      'Your Firebase account has no email address. Contact the CampusFix administrator.',
    )
  }

  if (env.FIREBASE_REQUIRE_VERIFIED_EMAIL && decoded.email_verified !== true) {
    throw new ApiError(
      403,
      'EMAIL_NOT_VERIFIED',
      'Please verify your email address before signing in. Check your inbox for the verification link.',
    )
  }

  const user = await prisma.user.findUnique({
    where: { email },
    include: { team: true },
  })

  const requiredRole = input.portal === 'admin' ? 'ADMIN' : 'STAFF'

  if (!user || user.role !== requiredRole) {
    throw new ApiError(403, 'PORTAL_NOT_AUTHORIZED', PORTAL_NOT_AUTHORIZED)
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      'ACCOUNT_DISABLED',
      'This account has been disabled. Contact the CampusFix administrator.',
    )
  }

  // Persist the Firebase UID → CampusFix user mapping for auditing. The
  // operation is best-effort and never blocks a valid sign-in.
  void rememberFirebaseIdentity({
    uid: decoded.uid,
    email,
    userId: user.id,
    role: user.role,
  })

  return {
    user: toUserDto(user),
    token: signAuthToken({ sub: user.id, role: user.role }),
  }
}

export async function getProfile(userId: string): Promise<UserDto> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { team: true },
  })

  if (!user || !user.isActive) {
    throw ApiError.unauthorized('This account is inactive or no longer exists')
  }

  return toUserDto(user)
}
