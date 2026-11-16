import { prisma } from '../config/database'
import { ApiError } from '../lib/api-error'
import { toUserDto } from '../lib/dto'
import type { UserDto } from '../lib/dto'
import { signAuthToken } from '../lib/jwt'
import { hashPassword, verifyPassword } from '../lib/password'
import { normalizeUsn } from '../utils/usn'
import type { LoginInput, RegisterInput } from '../validators/auth.schema'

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

  const existing = await prisma.user.findUnique({
    where: { usn },
    select: { id: true },
  })

  if (existing) {
    throw ApiError.conflict('An account with this USN already exists')
  }

  const passwordHash = await hashPassword(input.password)

  const user = await prisma.user.create({
    data: {
      usn,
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
