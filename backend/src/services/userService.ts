import { prisma } from '../config/database'
import { ApiError } from '../lib/api-error'
import { toTeamDto, toUserDto } from '../lib/dto'
import type { TeamDto, UserDto } from '../lib/dto'
import {
  deleteFirebaseAuthUserByEmail,
  isFirebaseConfigured,
  provisionFirebasePasswordUser,
} from '../lib/firebaseAdmin'
import { ROLE_TO_UI } from '../lib/enums'
import { hashPassword } from '../lib/password'
import { buildPaginationMeta, toSkipTake } from '../utils/pagination'
import type { PaginationMeta } from '../utils/pagination'
import { notifyStaffInvitation } from './emailService'
import type {
  CreateTeamInput,
  CreateUserInput,
  ListUsersInput,
  UpdateTeamInput,
  UpdateUserInput,
} from '../validators/user.schema'
import type { Prisma } from '../generated/prisma/client'

export type UserListResult = {
  items: UserDto[]
  meta: PaginationMeta
}

async function assertTeamExists(teamId: string): Promise<void> {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: { id: true, isActive: true },
  })

  if (!team || !team.isActive) {
    throw ApiError.unprocessable('The selected team does not exist or is inactive')
  }
}

export async function listUsers(query: ListUsersInput): Promise<UserListResult> {
  const where: Prisma.UserWhereInput = {}

  if (query.role) where.role = query.role
  if (query.teamId) where.teamId = query.teamId
  if (query.isActive !== undefined) where.isActive = query.isActive

  if (query.q) {
    // Case-insensitive matching comes from the utf8mb4 collation; MySQL does
    // not support Prisma's `mode: 'insensitive'`.
    where.OR = [
      { fullName: { contains: query.q } },
      { email: { contains: query.q } },
      { usn: { contains: query.q } },
    ]
  }

  const { skip, take } = toSkipTake(query.page, query.limit)

  const [total, users] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      include: { team: true },
      orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
      skip,
      take,
    }),
  ])

  return {
    items: users.map(toUserDto),
    meta: buildPaginationMeta(query.page, query.limit, total),
  }
}

export async function createUser(
  input: CreateUserInput,
  _actorId: string,
): Promise<UserDto> {
  if (input.role === 'STAFF' && !input.teamId) {
    throw ApiError.unprocessable('Staff accounts must be assigned to a team')
  }

  if (input.role !== 'STAFF' && input.teamId) {
    throw ApiError.unprocessable('Only staff accounts can belong to a team')
  }

  if (input.teamId) await assertTeamExists(input.teamId)

  const passwordHash = await hashPassword(input.password)

  const user = await prisma.user.create({
    data: {
      email: input.email,
      fullName: input.fullName,
      passwordHash,
      role: input.role,
      teamId: input.teamId ?? null,
    },
    include: { team: true },
  })

  // Staff and admin accounts also need a Firebase Authentication identity so
  // they can use the email/password portal. Provisioning is best-effort: a
  // Firebase outage must not lose the account the administrator just created.
  if (user.role === 'STAFF' || user.role === 'ADMIN') {
    if (isFirebaseConfigured()) {
      try {
        await provisionFirebasePasswordUser({
          email: input.email,
          password: input.password,
          displayName: input.fullName,
        })
      } catch (error) {
        console.warn(
          '[firebase] Could not provision the Firebase account for the new user:',
          (error as { code?: string }).code ?? 'unknown error',
        )
      }
    }

    void notifyStaffInvitation({
      email: input.email,
      fullName: user.fullName,
      role: ROLE_TO_UI[user.role],
      teamName: user.team?.name ?? null,
    })
  }

  return toUserDto(user)
}

export async function updateUser(
  userId: string,
  input: UpdateUserInput,
  actorId: string,
): Promise<UserDto> {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    include: { team: true },
  })

  if (!existing) throw ApiError.notFound('User not found')

  if (actorId === userId) {
    if (input.isActive === false) {
      throw ApiError.unprocessable('You cannot deactivate your own account')
    }
    if (input.role !== undefined && input.role !== 'ADMIN') {
      throw ApiError.unprocessable('You cannot change your own admin role')
    }
  }

  const nextRole = input.role ?? existing.role
  let nextTeamId =
    input.teamId !== undefined ? input.teamId : existing.teamId

  // Team membership only makes sense for staff. Changing a staff member to
  // another role clears the team automatically.
  if (nextRole !== 'STAFF') nextTeamId = null

  if (nextRole === 'STAFF' && !nextTeamId) {
    throw ApiError.unprocessable('Staff accounts must be assigned to a team')
  }

  if (nextTeamId) await assertTeamExists(nextTeamId)

  const data: Prisma.UserUncheckedUpdateInput = {
    role: nextRole,
    teamId: nextTeamId,
  }

  if (input.fullName !== undefined) data.fullName = input.fullName
  if (input.isActive !== undefined) data.isActive = input.isActive
  if (input.password !== undefined) {
    data.passwordHash = await hashPassword(input.password)
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data,
    include: { team: true },
  })

  return toUserDto(user)
}

export async function listTeams(): Promise<TeamDto[]> {
  const teams = await prisma.team.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { members: true } } },
  })

  return teams.map(toTeamDto)
}

export async function createTeam(input: CreateTeamInput): Promise<TeamDto> {
  const team = await prisma.team.create({
    data: {
      name: input.name,
      shortName: input.shortName,
      capacity: input.capacity,
    },
    include: { _count: { select: { members: true } } },
  })

  return toTeamDto(team)
}

export async function updateTeam(
  teamId: string,
  input: UpdateTeamInput,
): Promise<TeamDto> {
  const existing = await prisma.team.findUnique({
    where: { id: teamId },
    select: { id: true },
  })
  if (!existing) throw ApiError.notFound('Team not found')

  const team = await prisma.team.update({
    where: { id: teamId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.shortName !== undefined ? { shortName: input.shortName } : {}),
      ...(input.capacity !== undefined ? { capacity: input.capacity } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: { _count: { select: { members: true } } },
  })

  return toTeamDto(team)
}

export async function deleteUser(userId: string, actorId: string): Promise<void> {
  if (actorId === userId) {
    throw ApiError.unprocessable('You cannot delete your own account')
  }

  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, email: true },
  })

  if (!existing) throw ApiError.notFound('User not found')

  if (existing.role !== 'STAFF') {
    throw ApiError.forbidden('Only staff accounts can be deleted')
  }

  const reportedIssues = await prisma.issue.count({
    where: { reportedById: userId },
  })
  if (reportedIssues > 0) {
    throw ApiError.conflict(
      'This account cannot be deleted because it has submitted complaints as a reporter.',
    )
  }

  const now = new Date()

  await prisma.$transaction(async (tx) => {
    await tx.assignment.updateMany({
      where: { staffId: userId, unassignedAt: null },
      data: { unassignedAt: now },
    })
    await tx.assignment.updateMany({
      where: { staffId: userId },
      data: { staffId: null },
    })
    await tx.assignment.updateMany({
      where: { assignedById: userId },
      data: { assignedById: actorId },
    })
    await tx.issue.updateMany({
      where: { assignedStaffId: userId },
      data: { assignedStaffId: null },
    })
    await tx.issue.updateMany({
      where: { resolvedById: userId },
      data: { resolvedById: null },
    })
    await tx.issue.updateMany({
      where: { previousResolvedById: userId },
      data: { previousResolvedById: null },
    })
    await tx.issue.updateMany({
      where: { reopenedById: userId },
      data: { reopenedById: null },
    })
    await tx.comment.updateMany({
      where: { authorId: userId },
      data: { authorId: null },
    })
    await tx.issueEvent.updateMany({
      where: { actorId: userId },
      data: { actorId: null },
    })
    await tx.notification.deleteMany({
      where: { userId },
    })
    await tx.user.delete({ where: { id: userId } })
  })

  if (existing.email && isFirebaseConfigured()) {
    void deleteFirebaseAuthUserByEmail(existing.email)
  }
}
