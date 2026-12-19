import assert from 'node:assert/strict'
import test from 'node:test'
import { prisma } from '../src/config/database'
import { ApiError } from '../src/lib/api-error'
import { hashPassword } from '../src/lib/password'
import * as authService from '../src/services/authService'
import * as issueService from '../src/services/issueService'
import * as userService from '../src/services/userService'
import type { AuthenticatedUser } from '../src/types/express'
import {
  changePasswordSchema,
  updateProfileSchema,
} from '../src/validators/auth.schema'
import { updateTeamSchema } from '../src/validators/user.schema'

const TEAM_ID = '11111111-1111-4111-8111-111111111111'
const STUDENT_ID = '22222222-2222-4222-8222-222222222222'
const STAFF_ID = '44444444-4444-4444-8444-444444444444'
const OTHER_STAFF_ID = '55555555-5555-4555-8555-555555555555'
const ADMIN_ID = '66666666-6666-4666-8666-666666666666'
const ISSUE_ID = '77777777-7777-4777-8777-777777777777'

const studentActor: AuthenticatedUser = {
  id: STUDENT_ID,
  email: '',
  fullName: '4AL50CS001',
  role: 'STUDENT',
  teamId: null,
}

const staffActor: AuthenticatedUser = {
  id: STAFF_ID,
  email: 'elena@campusfix.demo',
  fullName: 'Elena Vance',
  role: 'STAFF',
  teamId: TEAM_ID,
}

const otherStaffActor: AuthenticatedUser = {
  id: OTHER_STAFF_ID,
  email: 'sam@campusfix.demo',
  fullName: 'Sam Patel',
  role: 'STAFF',
  teamId: TEAM_ID,
}

const adminActor: AuthenticatedUser = {
  id: ADMIN_ID,
  email: 'admin@campusfix.demo',
  fullName: 'Campus Admin',
  role: 'ADMIN',
  teamId: null,
}

test('Validators enforce profile, password change, and team update rules', () => {
  assert.throws(() => updateProfileSchema.parse({}))
  assert.doesNotThrow(() =>
    updateProfileSchema.parse({ fullName: 'Aarav Sharma', email: 'aarav@campus.edu' }),
  )

  assert.throws(() =>
    changePasswordSchema.parse({ currentPassword: 'old', newPassword: 'short' }),
  )
  assert.doesNotThrow(() =>
    changePasswordSchema.parse({
      currentPassword: 'old-password-1',
      newPassword: 'new-password-2',
    }),
  )

  assert.throws(() => updateTeamSchema.parse({}))
  assert.doesNotThrow(() =>
    updateTeamSchema.parse({ capacity: 10, isActive: true }),
  )
})

test('createIssue rejects duplicate active complaint at the same location', async () => {
  const originalTransaction = prisma.$transaction.bind(prisma)
  ;(prisma as unknown as { $transaction: unknown }).$transaction = async (
    cb: (tx: unknown) => Promise<unknown>,
  ) =>
    cb({
      issue: {
        findFirst: async () => ({ ticketNumber: 1042 }),
      },
    })

  try {
    await assert.rejects(
      () =>
        issueService.createIssue(
          {
            title: 'Fan not working',
            description: 'Ceiling fan in front row is not spinning.',
            category: 'ELECTRICAL',
            priority: 'MEDIUM',
            building: 'Academic Block A',
            roomNumber: '204',
          },
          studentActor,
          null,
        ),
      (err: unknown) =>
        err instanceof ApiError &&
        err.statusCode === 409 &&
        err.message.includes('CF-1042'),
    )
  } finally {
    ;(prisma as unknown as { $transaction: unknown }).$transaction =
      originalTransaction
  }
})

test('attachImage blocks staff and closed issues', async () => {
  const originalFindUnique = prisma.issue.findUnique
  const baseIssue = {
    id: ISSUE_ID,
    ticketNumber: 1050,
    title: 'Broken chair',
    description: 'Chair leg is loose.',
    category: 'FURNITURE',
    priority: 'LOW',
    status: 'OPEN',
    building: 'Academic Block B',
    roomNumber: '101',
    imagePath: null,
    resolutionImagePath: null,
    previousResolutionImagePath: null,
    reportedById: STUDENT_ID,
    assignedTeamId: TEAM_ID,
    assignedStaffId: STAFF_ID,
    resolvedById: null,
    previousResolvedById: null,
    reopenedById: null,
    verificationStatus: 'NONE',
    reopenCount: 0,
    dueAt: null,
    resolvedAt: null,
    previousResolvedAt: null,
    confirmedAt: null,
    reopenedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    reportedBy: { id: STUDENT_ID, fullName: null, usn: '4AL50CS001', role: 'STUDENT' },
    assignedTeam: { id: TEAM_ID, name: 'Carpentry', shortName: 'Carpentry' },
    assignedStaff: { id: STAFF_ID, fullName: 'Elena Vance' },
    resolvedBy: null,
    previousResolvedBy: null,
    reopenedBy: null,
  }

  ;(prisma.issue as unknown as { findUnique: unknown }).findUnique = async () =>
    baseIssue

  try {
    await assert.rejects(
      () => issueService.attachImage(ISSUE_ID, staffActor, 'test.jpg'),
      (err: unknown) => err instanceof ApiError && err.statusCode === 403,
    )
    ;(prisma.issue as unknown as { findUnique: unknown }).findUnique = async () => ({
      ...baseIssue,
      status: 'CLOSED',
    })

    await assert.rejects(
      () => issueService.attachImage(ISSUE_ID, studentActor, 'test.jpg'),
      (err: unknown) => err instanceof ApiError && err.statusCode === 422,
    )
  } finally {
    ;(prisma.issue as unknown as { findUnique: unknown }).findUnique =
      originalFindUnique
  }
})

test('claimIssue assigns staff, starts work, and blocks conflicting claims', async () => {
  const originalFindUnique = prisma.issue.findUnique
  const originalTransaction = prisma.$transaction.bind(prisma)

  const openIssue = {
    id: ISSUE_ID,
    ticketNumber: 1060,
    title: 'Projector dim',
    description: 'Projector lamp is very dim.',
    category: 'IT_NETWORK',
    priority: 'HIGH',
    status: 'OPEN',
    building: 'Main Auditorium',
    roomNumber: 'Hall 1',
    imagePath: null,
    resolutionImagePath: null,
    previousResolutionImagePath: null,
    reportedById: STUDENT_ID,
    assignedTeamId: TEAM_ID,
    assignedStaffId: null as string | null,
    resolvedById: null,
    previousResolvedById: null,
    reopenedById: null,
    verificationStatus: 'NONE',
    reopenCount: 0,
    dueAt: null,
    resolvedAt: null,
    previousResolvedAt: null,
    confirmedAt: null,
    reopenedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    reportedBy: { id: STUDENT_ID, fullName: null, usn: '4AL50CS001', role: 'STUDENT' },
    assignedTeam: { id: TEAM_ID, name: 'IT Support', shortName: 'IT' },
    assignedStaff: null as { id: string; fullName: string } | null,
    resolvedBy: null,
    previousResolvedBy: null,
    reopenedBy: null,
  }

  ;(prisma.issue as unknown as { findUnique: unknown }).findUnique = async () =>
    openIssue
  ;(prisma as unknown as { $transaction: unknown }).$transaction = async (
    cb: (tx: unknown) => Promise<unknown>,
  ) =>
    cb({
      $queryRaw: async () => [],
      issue: {
        findUnique: async () => openIssue,
        update: async ({ data }: { data: { status: string; assignedStaffId: string } }) => ({
          ...openIssue,
          status: data.status,
          assignedStaffId: data.assignedStaffId,
          assignedStaff: { id: STAFF_ID, fullName: 'Elena Vance' },
        }),
      },
      assignment: {
        updateMany: async () => ({ count: 0 }),
        create: async () => ({ id: 'assign-1' }),
      },
      issueEvent: {
        create: async () => ({ id: 'evt-1' }),
      },
    })

  try {
    await assert.rejects(
      () => issueService.claimIssue(ISSUE_ID, adminActor),
      (err: unknown) => err instanceof ApiError && err.statusCode === 403,
    )

    const claimed = await issueService.claimIssue(ISSUE_ID, staffActor)
    assert.equal(claimed.status, 'In progress')
    assert.equal(claimed.assignedStaffId, STAFF_ID)

    openIssue.assignedStaffId = STAFF_ID
    await assert.rejects(
      () => issueService.claimIssue(ISSUE_ID, otherStaffActor),
      (err: unknown) => err instanceof ApiError && err.statusCode === 409,
    )
  } finally {
    ;(prisma.issue as unknown as { findUnique: unknown }).findUnique =
      originalFindUnique
    ;(prisma as unknown as { $transaction: unknown }).$transaction =
      originalTransaction
  }
})

test('changePassword verifies current password and hashes new password', async () => {
  const originalFindUnique = prisma.user.findUnique
  const originalUpdate = prisma.user.update
  const existingHash = await hashPassword('CurrentPass123!')
  let updatedHash = ''

  ;(prisma.user as unknown as { findUnique: unknown }).findUnique = async () => ({
    id: STUDENT_ID,
    isActive: true,
    passwordHash: existingHash,
  })
  ;(prisma.user as unknown as { update: unknown }).update = async ({
    data,
  }: {
    data: { passwordHash: string }
  }) => {
    updatedHash = data.passwordHash
    return { id: STUDENT_ID }
  }

  try {
    await assert.rejects(
      () =>
        authService.changePassword(STUDENT_ID, {
          currentPassword: 'WrongPassword!',
          newPassword: 'NewPassword456!',
        }),
      (err: unknown) => err instanceof ApiError && err.statusCode === 401,
    )

    await authService.changePassword(STUDENT_ID, {
      currentPassword: 'CurrentPass123!',
      newPassword: 'NewPassword456!',
    })
    assert.ok(updatedHash.length > 20)
    assert.notEqual(updatedHash, existingHash)
  } finally {
    ;(prisma.user as unknown as { findUnique: unknown }).findUnique =
      originalFindUnique
    ;(prisma.user as unknown as { update: unknown }).update = originalUpdate
  }
})

test('updateTeam updates team details cleanly', async () => {
  const originalFindUnique = prisma.team.findUnique
  const originalUpdate = prisma.team.update

  ;(prisma.team as unknown as { findUnique: unknown }).findUnique = async () => ({
    id: TEAM_ID,
  })
  ;(prisma.team as unknown as { update: unknown }).update = async ({
    data,
  }: {
    data: { capacity?: number; isActive?: boolean }
  }) => ({
    id: TEAM_ID,
    name: 'Electrical team',
    shortName: 'Electrical',
    capacity: data.capacity ?? 6,
    isActive: data.isActive ?? true,
    createdAt: new Date(),
    updatedAt: new Date(),
    _count: { members: 3 },
  })

  try {
    const updated = await userService.updateTeam(TEAM_ID, {
      capacity: 12,
      isActive: true,
    })
    assert.equal(updated.capacity, 12)
    assert.equal(updated.memberCount, 3)
  } finally {
    ;(prisma.team as unknown as { findUnique: unknown }).findUnique =
      originalFindUnique
    ;(prisma.team as unknown as { update: unknown }).update = originalUpdate
  }
})
