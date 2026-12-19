import assert from 'node:assert/strict'
import test, { beforeEach } from 'node:test'
import { prisma } from '../src/config/database'
import { parseIssueStatus } from '../src/lib/enums'
import * as dashboardService from '../src/services/dashboardService'
import * as issueService from '../src/services/issueService'
import * as notificationService from '../src/services/notificationService'
import type { AuthenticatedUser } from '../src/types/express'
import {
  updateIssueSchema,
  verifyResolutionSchema,
} from '../src/validators/issue.schema'

type MockUser = {
  id: string
  usn: string | null
  email: string | null
  fullName: string | null
  role: 'STUDENT' | 'STAFF' | 'ADMIN'
  teamId: string | null
  isActive: boolean
}

type MockTeam = {
  id: string
  name: string
  shortName: string
  capacity: number
  isActive: boolean
}

type MockIssue = {
  id: string
  ticketNumber: number
  title: string
  description: string
  category: 'ELECTRICAL' | 'PLUMBING' | 'FURNITURE' | 'CLEANLINESS' | 'IT_NETWORK' | 'OTHER'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  status: 'OPEN' | 'IN_PROGRESS' | 'AWAITING_CONFIRMATION' | 'REOPENED' | 'CLOSED' | 'RESOLVED'
  building: string
  roomNumber: string | null
  imagePath: string | null
  resolutionImagePath: string | null
  previousResolutionImagePath: string | null
  reportedById: string
  assignedTeamId: string | null
  assignedStaffId: string | null
  resolvedById: string | null
  previousResolvedById: string | null
  reopenedById: string | null
  verificationStatus: 'NONE' | 'PENDING' | 'CONFIRMED' | 'REJECTED'
  reopenCount: number
  dueAt: Date | null
  resolvedAt: Date | null
  previousResolvedAt: Date | null
  confirmedAt: Date | null
  reopenedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

type MockEvent = {
  id: string
  issueId: string
  actorId: string | null
  type:
    | 'REPORTED'
    | 'ASSIGNED'
    | 'STATUS_CHANGED'
    | 'PRIORITY_CHANGED'
    | 'COMMENTED'
    | 'REOPENED'
    | 'STUDENT_CONFIRMED'
  fromStatus: MockIssue['status'] | null
  toStatus: MockIssue['status'] | null
  fromPriority: MockIssue['priority'] | null
  toPriority: MockIssue['priority'] | null
  note: string | null
  createdAt: Date
}

type MockNotification = {
  id: string
  userId: string
  issueId: string
  type:
    | 'COMPLAINT_RESOLVED'
    | 'COMPLAINT_REOPENED_CONFIRMATION'
    | 'COMPLAINT_REOPENED_STAFF'
    | 'COMPLAINT_CONFIRMED_CLOSED'
  title: string
  message: string
  dedupeKey: string | null
  isRead: boolean
  readAt: Date | null
  createdAt: Date
}

const TEAM_ID = '11111111-1111-4111-8111-111111111111'
const STUDENT_ID = '22222222-2222-4222-8222-222222222222'
const OTHER_STUDENT_ID = '33333333-3333-4333-8333-333333333333'
const STAFF_ID = '44444444-4444-4444-8444-444444444444'
const STAFF_PEER_ID = '55555555-5555-4555-8555-555555555555'
const ADMIN_ID = '66666666-6666-4666-8666-666666666666'

const studentActor: AuthenticatedUser = {
  id: STUDENT_ID,
  email: null,
  usn: '4AL50CS001',
  fullName: '4AL50CS001',
  role: 'STUDENT',
  teamId: null,
}

const otherStudentActor: AuthenticatedUser = {
  id: OTHER_STUDENT_ID,
  email: null,
  usn: '4AL50CS002',
  fullName: '4AL50CS002',
  role: 'STUDENT',
  teamId: null,
}

const staffActor: AuthenticatedUser = {
  id: STAFF_ID,
  email: 'elena@campusfix.demo',
  usn: null,
  fullName: 'Elena Vance',
  role: 'STAFF',
  teamId: TEAM_ID,
}

const adminActor: AuthenticatedUser = {
  id: ADMIN_ID,
  email: 'admin@campusfix.demo',
  usn: null,
  fullName: 'CampusFix Admin',
  role: 'ADMIN',
  teamId: null,
}

const store = {
  seq: 1000,
  idCounter: 1,
  teams: [] as MockTeam[],
  users: [] as MockUser[],
  issues: [] as MockIssue[],
  events: [] as MockEvent[],
  notifications: [] as MockNotification[],
}

function nextUuid(): string {
  const hex = (store.idCounter++).toString(16).padStart(12, '0')
  return `aaaaaaaa-aaaa-4aaa-8aaa-${hex}`
}

function hydrateIssue(issue: MockIssue) {
  const userById = new Map(store.users.map((u) => [u.id, u]))
  const teamById = new Map(store.teams.map((t) => [t.id, t]))
  const rep = userById.get(issue.reportedById)!
  const team = issue.assignedTeamId ? (teamById.get(issue.assignedTeamId) ?? null) : null
  const staff = issue.assignedStaffId ? (userById.get(issue.assignedStaffId) ?? null) : null
  const resBy = issue.resolvedById ? (userById.get(issue.resolvedById) ?? null) : null
  const prevResBy = issue.previousResolvedById
    ? (userById.get(issue.previousResolvedById) ?? null)
    : null
  const reopBy = issue.reopenedById ? (userById.get(issue.reopenedById) ?? null) : null

  return {
    ...issue,
    reportedBy: rep,
    assignedTeam: team,
    assignedStaff: staff,
    resolvedBy: resBy,
    previousResolvedBy: prevResBy,
    reopenedBy: reopBy,
  }
}

function matchesWhere(issue: MockIssue, where: Record<string, unknown> | undefined): boolean {
  if (!where) return true
  if (Array.isArray(where.AND)) {
    return (where.AND as Record<string, unknown>[]).every((w) => matchesWhere(issue, w))
  }
  if (Array.isArray(where.OR)) {
    return (where.OR as Record<string, unknown>[]).some((w) => matchesWhere(issue, w))
  }
  if (where.reportedById && issue.reportedById !== where.reportedById) return false
  if (where.assignedTeamId && issue.assignedTeamId !== where.assignedTeamId) return false
  if (where.assignedStaffId && issue.assignedStaffId !== where.assignedStaffId) return false
  if (where.status) {
    if (typeof where.status === 'string' && issue.status !== where.status) return false
    if (
      typeof where.status === 'object' &&
      where.status !== null &&
      Array.isArray((where.status as { in?: string[] }).in) &&
      !(where.status as { in: string[] }).in.includes(issue.status)
    ) {
      return false
    }
  }
  return true
}

function installPrismaMock() {
  const mockClient: Record<string, unknown> = {
    $queryRaw: async () => [],
    $transaction: async (fnOrOps: unknown) => {
      if (typeof fnOrOps === 'function') {
        return (fnOrOps as (tx: unknown) => Promise<unknown>)(mockClient)
      }
      if (Array.isArray(fnOrOps)) {
        return Promise.all(fnOrOps)
      }
      return null
    },
    team: {
      findMany: async ({ where }: { where?: { id?: string; isActive?: boolean } }) =>
        store.teams.filter(
          (t) =>
            (where?.isActive === undefined || t.isActive === where.isActive) &&
            (where?.id === undefined || t.id === where.id),
        ),
    },
    user: {
      findMany: async ({
        where,
      }: {
        where?: { role?: string; isActive?: boolean; teamId?: string }
      }) =>
        store.users.filter(
          (u) =>
            (where?.role === undefined || u.role === where.role) &&
            (where?.isActive === undefined || u.isActive === where.isActive) &&
            (where?.teamId === undefined || u.teamId === where.teamId),
        ),
    },
    issue: {
      findFirst: async ({ where }: { where?: Record<string, unknown> }) => {
        const found = store.issues.find((item) => matchesWhere(item, where))
        return found ? hydrateIssue(found) : null
      },
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const now = new Date()
        const created: MockIssue = {
          id: nextUuid(),
          ticketNumber: ++store.seq,
          title: String(data.title),
          description: String(data.description),
          category: data.category as MockIssue['category'],
          priority: (data.priority as MockIssue['priority']) ?? 'MEDIUM',
          status: 'OPEN',
          building: String(data.building),
          roomNumber: (data.roomNumber as string | null) ?? null,
          imagePath: (data.imagePath as string | null) ?? null,
          resolutionImagePath: null,
          previousResolutionImagePath: null,
          reportedById: String(data.reportedById),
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
          createdAt: now,
          updatedAt: now,
        }
        store.issues.push(created)
        return hydrateIssue(created)
      },
      findUnique: async ({
        where,
      }: {
        where: { id?: string; ticketNumber?: number }
      }) => {
        const found = store.issues.find(
          (i) =>
            (where.id !== undefined && i.id === where.id) ||
            (where.ticketNumber !== undefined && i.ticketNumber === where.ticketNumber),
        )
        return found ? hydrateIssue(found) : null
      },
      findMany: async ({ where }: { where?: Record<string, unknown> }) =>
        store.issues
          .filter((i) => matchesWhere(i, where))
          .map(hydrateIssue),
      count: async ({ where }: { where?: Record<string, unknown> }) =>
        store.issues.filter((i) => matchesWhere(i, where)).length,
      groupBy: async ({
        by,
        where,
      }: {
        by: string[]
        where?: Record<string, unknown>
      }) => {
        const filtered = store.issues.filter((i) => matchesWhere(i, where))
        const field = by[0]!
        const counts = new Map<unknown, number>()
        for (const item of filtered) {
          const key = (item as Record<string, unknown>)[field]
          counts.set(key, (counts.get(key) ?? 0) + 1)
        }
        return Array.from(counts.entries()).map(([k, _all]) => ({
          [field]: k,
          _count: { _all },
        }))
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string }
        data: Record<string, unknown>
      }) => {
        const issue = store.issues.find((i) => i.id === where.id)!
        for (const [k, v] of Object.entries(data)) {
          if (k === 'resolvedBy' && typeof v === 'object' && v !== null) {
            const rel = v as { connect?: { id: string }; disconnect?: boolean }
            issue.resolvedById = rel.connect ? rel.connect.id : null
          } else if (k === 'previousResolvedBy' && typeof v === 'object' && v !== null) {
            const rel = v as { connect?: { id: string }; disconnect?: boolean }
            issue.previousResolvedById = rel.connect ? rel.connect.id : null
          } else if (k === 'reopenedBy' && typeof v === 'object' && v !== null) {
            const rel = v as { connect?: { id: string }; disconnect?: boolean }
            issue.reopenedById = rel.connect ? rel.connect.id : null
          } else {
            ;(issue as Record<string, unknown>)[k] = v
          }
        }
        issue.updatedAt = new Date(Date.now() + store.idCounter++)
        return hydrateIssue(issue)
      },
    },
    issueEvent: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const ev: MockEvent = {
          id: nextUuid(),
          issueId: String(data.issueId),
          actorId: (data.actorId as string | null) ?? null,
          type: data.type as MockEvent['type'],
          fromStatus: (data.fromStatus as MockIssue['status'] | null) ?? null,
          toStatus: (data.toStatus as MockIssue['status'] | null) ?? null,
          fromPriority: (data.fromPriority as MockIssue['priority'] | null) ?? null,
          toPriority: (data.toPriority as MockIssue['priority'] | null) ?? null,
          note: (data.note as string | null) ?? null,
          createdAt: new Date(),
        }
        store.events.push(ev)
        return ev
      },
      createMany: async ({ data }: { data: Record<string, unknown>[] }) => {
        for (const item of data) {
          await (mockClient.issueEvent as { create: (arg: { data: Record<string, unknown> }) => Promise<unknown> }).create({
            data: item,
          })
        }
        return { count: data.length }
      },
      findMany: async ({ where }: { where: { issueId: string } }) => {
        const userById = new Map(store.users.map((u) => [u.id, u]))
        return store.events
          .filter((e) => e.issueId === where.issueId)
          .map((e) => ({
            ...e,
            actor: e.actorId ? (userById.get(e.actorId) ?? null) : null,
          }))
      },
    },
    notification: {
      createMany: async ({
        data,
        skipDuplicates,
      }: {
        data: Record<string, unknown>[]
        skipDuplicates?: boolean
      }) => {
        let count = 0
        for (const row of data) {
          const dedupeKey = (row.dedupeKey as string | null) ?? null
          if (
            skipDuplicates &&
            dedupeKey &&
            store.notifications.some((n) => n.dedupeKey === dedupeKey)
          ) {
            continue
          }
          store.notifications.push({
            id: nextUuid(),
            userId: String(row.userId),
            issueId: String(row.issueId),
            type: row.type as MockNotification['type'],
            title: String(row.title),
            message: String(row.message),
            dedupeKey,
            isRead: false,
            readAt: null,
            createdAt: new Date(),
          })
          count += 1
        }
        return { count }
      },
      findMany: async ({ where }: { where: { userId: string } }) => {
        const userById = new Map(store.users.map((u) => [u.id, u]))
        return store.notifications
          .filter((n) => n.userId === where.userId)
          .map((n) => {
            const issue = store.issues.find((i) => i.id === n.issueId)!
            return {
              ...n,
              issue: {
                ...issue,
                resolvedBy: issue.resolvedById
                  ? (userById.get(issue.resolvedById) ?? null)
                  : null,
              },
            }
          })
      },
      count: async ({ where }: { where: { userId: string; isRead?: boolean } }) =>
        store.notifications.filter(
          (n) =>
            n.userId === where.userId &&
            (where.isRead === undefined || n.isRead === where.isRead),
        ).length,
      findFirst: async ({ where }: { where: { id: string; userId: string } }) => {
        const n = store.notifications.find(
          (row) => row.id === where.id && row.userId === where.userId,
        )
        if (!n) return null
        const issue = store.issues.find((i) => i.id === n.issueId)!
        const userById = new Map(store.users.map((u) => [u.id, u]))
        return {
          ...n,
          issue: {
            ...issue,
            resolvedBy: issue.resolvedById
              ? (userById.get(issue.resolvedById) ?? null)
              : null,
          },
        }
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string }
        data: { isRead?: boolean; readAt?: Date }
      }) => {
        const n = store.notifications.find((row) => row.id === where.id)!
        if (data.isRead !== undefined) n.isRead = data.isRead
        if (data.readAt !== undefined) n.readAt = data.readAt
        const issue = store.issues.find((i) => i.id === n.issueId)!
        const userById = new Map(store.users.map((u) => [u.id, u]))
        return {
          ...n,
          issue: {
            ...issue,
            resolvedBy: issue.resolvedById
              ? (userById.get(issue.resolvedById) ?? null)
              : null,
          },
        }
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { userId: string; issueId?: string; type?: string; isRead?: boolean }
        data: { isRead: boolean; readAt: Date }
      }) => {
        let count = 0
        for (const n of store.notifications) {
          if (
            n.userId === where.userId &&
            (where.issueId === undefined || n.issueId === where.issueId) &&
            (where.type === undefined || n.type === where.type) &&
            (where.isRead === undefined || n.isRead === where.isRead)
          ) {
            n.isRead = data.isRead
            n.readAt = data.readAt
            count += 1
          }
        }
        return { count }
      },
    },
  }

  Object.assign(prisma as unknown as Record<string, unknown>, mockClient)
}

beforeEach(() => {
  store.seq = 1000
  store.idCounter = 1
  store.teams = [
    {
      id: TEAM_ID,
      name: 'Electrical team',
      shortName: 'Electrical',
      capacity: 6,
      isActive: true,
    },
  ]
  store.users = [
    {
      id: STUDENT_ID,
      usn: '4AL50CS001',
      email: null,
      fullName: '4AL50CS001',
      role: 'STUDENT',
      teamId: null,
      isActive: true,
    },
    {
      id: OTHER_STUDENT_ID,
      usn: '4AL50CS002',
      email: null,
      fullName: '4AL50CS002',
      role: 'STUDENT',
      teamId: null,
      isActive: true,
    },
    {
      id: STAFF_ID,
      usn: null,
      email: 'elena@campusfix.demo',
      fullName: 'Elena Vance',
      role: 'STAFF',
      teamId: TEAM_ID,
      isActive: true,
    },
    {
      id: STAFF_PEER_ID,
      usn: null,
      email: 'marcus@campusfix.demo',
      fullName: 'Marcus Chen',
      role: 'STAFF',
      teamId: TEAM_ID,
      isActive: true,
    },
    {
      id: ADMIN_ID,
      usn: null,
      email: 'admin@campusfix.demo',
      fullName: 'CampusFix Admin',
      role: 'ADMIN',
      teamId: null,
      isActive: true,
    },
  ]
  store.issues = []
  store.events = []
  store.notifications = []
  installPrismaMock()
})

test('Scenario 1: staff resolution notifies student and student confirmation closes complaint', async () => {
  const created = await issueService.createIssue(
    {
      title: 'Ceiling fan not spinning',
      description: 'Ceiling fan above front row stops intermittently during lectures.',
      category: 'ELECTRICAL',
      priority: 'HIGH',
      building: 'Academic Block A',
      roomNumber: 'Room 204',
    },
    studentActor,
    null,
  )
  assert.equal(created.status, 'Open')

  // Staff view hides student USN
  const staffView = await issueService.getIssue(created.id, staffActor)
  assert.equal(staffView.reportedBy, 'Student')
  assert.ok(!staffView.reportedBy.includes('4AL50CS001'))

  // Staff marks resolved -> moves to Awaiting Student Confirmation (not Closed)
  const awaiting = await issueService.updateIssue(
    created.id,
    { status: 'AWAITING_CONFIRMATION' },
    staffActor,
  )
  assert.equal(awaiting.status, 'Awaiting Student Confirmation')
  assert.equal(awaiting.verificationStatus, 'Pending')
  assert.equal(awaiting.resolvedById, STAFF_ID)
  assert.ok(awaiting.resolvedAt)

  // Staff and Admin cannot silently bypass verification to Closed
  await assert.rejects(
    () => issueService.updateIssue(created.id, { status: 'CLOSED' }, adminActor),
    /Only the original student/,
  )
  await assert.rejects(
    () => issueService.updateIssue(created.id, { status: 'CLOSED' }, staffActor),
    /Only the original student/,
  )

  // Student receives unread persistent notification with exact required message format
  const notifFeed = await notificationService.listUserNotifications(STUDENT_ID)
  assert.equal(notifFeed.unreadCount, 1)
  assert.equal(notifFeed.items[0]!.title, 'Complaint Marked as Resolved')
  assert.equal(
    notifFeed.items[0]!.message,
    'Your complaint regarding Ceiling fan above front row stops intermittently during lectures. in Academic Block A · Room 204 has been marked as resolved by the maintenance team.',
  )
  assert.equal(notifFeed.items[0]!.issue.id, created.id)

  // Student selects YES, THE PROBLEM IS FIXED
  const closed = await issueService.verifyIssueResolution(
    created.id,
    { decision: 'FIXED' },
    studentActor,
  )
  assert.equal(closed.status, 'Closed')
  assert.equal(closed.verificationStatus, 'Confirmed')
  assert.ok(closed.confirmedAt)

  // Repeated confirmation is rejected
  await assert.rejects(
    () =>
      issueService.verifyIssueResolution(
        created.id,
        { decision: 'FIXED' },
        studentActor,
      ),
    /not awaiting student confirmation/,
  )

  // Dashboard counts track Closed accurately
  const stats = await dashboardService.getDashboard(adminActor)
  assert.equal(stats.counts.closed, 1)
  assert.equal(stats.counts.awaitingConfirmation, 0)
})

test('Scenario 2: student rejection reopens existing ticket, notifies staff, and supports re-resolution', async () => {
  const created = await issueService.createIssue(
    {
      title: 'Projector flickering',
      description: 'Projector disconnects every five minutes in Lecture Hall 2.',
      category: 'IT_NETWORK',
      priority: 'URGENT',
      building: 'Lecture Hall',
      roomNumber: 'Hall 2',
    },
    studentActor,
    null,
  )

  await issueService.updateIssue(
    created.id,
    { status: 'AWAITING_CONFIRMATION' },
    staffActor,
  )

  // Another student cannot confirm or reopen this complaint
  await assert.rejects(
    () =>
      issueService.verifyIssueResolution(
        created.id,
        { decision: 'NOT_FIXED' },
        otherStudentActor,
      ),
    /Issue not found/,
  )

  // Original student selects NO, THE PROBLEM IS NOT FIXED
  const reopened = await issueService.verifyIssueResolution(
    created.id,
    { decision: 'NOT_FIXED', reason: 'Flickering returned during afternoon class' },
    studentActor,
  )

  // Preserves original complaint ID and records reopening metadata + previous resolution attempt
  assert.equal(reopened.id, created.id)
  assert.equal(reopened.uuid, created.uuid)
  assert.equal(reopened.status, 'Reopened')
  assert.equal(reopened.verificationStatus, 'Rejected')
  assert.equal(reopened.reopenCount, 1)
  assert.ok(reopened.reopenedAt)
  assert.ok(reopened.previousResolvedAt)
  assert.equal(reopened.previousResolvedByName, 'Elena Vance')
  assert.equal(store.issues.length, 1)

  // Staff team receives reopening notification with zero USN leakage
  const staffNotifs = await notificationService.listUserNotifications(STAFF_ID)
  assert.equal(staffNotifs.unreadCount, 1)
  assert.equal(staffNotifs.items[0]!.type, 'COMPLAINT_REOPENED_STAFF')
  assert.ok(!staffNotifs.items[0]!.message.includes('4AL50CS001'))

  const peerNotifs = await notificationService.listUserNotifications(STAFF_PEER_ID)
  assert.equal(peerNotifs.unreadCount, 1)

  // Mark notification read works for recipient and rejects non-owner
  await assert.rejects(
    () => notificationService.markNotificationRead(staffNotifs.items[0]!.id, OTHER_STUDENT_ID),
    /Notification not found/,
  )
  const readNotif = await notificationService.markNotificationRead(
    staffNotifs.items[0]!.id,
    STAFF_ID,
  )
  assert.equal(readNotif.isRead, true)

  // Staff moves Reopened -> In progress -> marks resolved again (repeating verification)
  const inProgress = await issueService.updateIssue(
    created.id,
    { status: 'IN_PROGRESS' },
    staffActor,
  )
  assert.equal(inProgress.status, 'In progress')

  const secondAwaiting = await issueService.updateIssue(
    created.id,
    { status: 'AWAITING_CONFIRMATION' },
    staffActor,
  )
  assert.equal(secondAwaiting.status, 'Awaiting Student Confirmation')
  assert.equal(secondAwaiting.verificationStatus, 'Pending')

  // Student receives a new verification notification
  const studentNotifs = await notificationService.listUserNotifications(STUDENT_ID)
  const unreadResolved = studentNotifs.items.filter(
    (n) => n.type === 'COMPLAINT_RESOLVED' && !n.isRead,
  )
  assert.equal(unreadResolved.length, 1)

  // Dedupe guard prevents duplicate notifications on identical key
  await prisma.$transaction(async (tx) => {
    await notificationService.persistNotifications(tx, [
      {
        userId: STUDENT_ID,
        issueId: created.uuid,
        type: 'COMPLAINT_RESOLVED',
        title: 'Duplicate Test',
        message: 'Should be skipped',
        dedupeKey: 'unique-key-1',
      },
      {
        userId: STUDENT_ID,
        issueId: created.uuid,
        type: 'COMPLAINT_RESOLVED',
        title: 'Duplicate Test',
        message: 'Should be skipped',
        dedupeKey: 'unique-key-1',
      },
    ])
  })
  const afterDedupe = store.notifications.filter((n) => n.dedupeKey === 'unique-key-1')
  assert.equal(afterDedupe.length, 1)

  // Full history preserves every event across cycles
  const history = await issueService.getIssueHistory(created.id, staffActor)
  assert.ok(history.some((e) => e.type === 'REOPENED'))
  assert.ok(!history.some((e) => (e.actorName ?? '').includes('4AL50CS001')))
})

test('Validators & status parsers accept verification lifecycle statuses cleanly', () => {
  assert.equal(parseIssueStatus('Awaiting Student Confirmation'), 'AWAITING_CONFIRMATION')
  assert.equal(parseIssueStatus('Reopened'), 'REOPENED')
  assert.equal(parseIssueStatus('Closed'), 'CLOSED')
  assert.equal(parseIssueStatus('Resolved'), 'AWAITING_CONFIRMATION')

  const validUpdate = updateIssueSchema.safeParse({ status: 'Awaiting Student Confirmation' })
  assert.equal(validUpdate.success, true)

  const validVerify = verifyResolutionSchema.safeParse({
    decision: 'NOT_FIXED',
    reason: 'Still broken',
  })
  assert.equal(validVerify.success, true)
})

test('After-repair proof photo saves on resolve, moves to previous on reopen, and blocks non-resolve uploads', async () => {
  const created = await issueService.createIssue(
    {
      title: 'Broken classroom switchboard',
      description: 'Main wall switchboard sparks intermittently near podium.',
      category: 'ELECTRICAL',
      priority: 'HIGH',
      building: 'Main Academic Block',
      roomNumber: 'Room 105',
    },
    studentActor,
    '/uploads/before-switch.jpg',
  )
  assert.equal(created.imageUrl, '/uploads/before-switch.jpg')
  assert.equal(created.resolutionImageUrl, null)

  await assert.rejects(
    () =>
      issueService.updateIssue(
        created.id,
        { status: 'IN_PROGRESS' },
        staffActor,
        '/uploads/should-fail.jpg',
      ),
    /after-repair photo can only be attached when marking a complaint as resolved/i,
  )

  const resolved1 = await issueService.updateIssue(
    created.id,
    { status: 'AWAITING_CONFIRMATION' },
    staffActor,
    '/uploads/after-fix-1.jpg',
  )
  assert.equal(resolved1.imageUrl, '/uploads/before-switch.jpg')
  assert.equal(resolved1.resolutionImageUrl, '/uploads/after-fix-1.jpg')

  const reopened = await issueService.verifyIssueResolution(
    created.id,
    { decision: 'NOT_FIXED', reason: 'Switch still loose' },
    studentActor,
  )
  assert.equal(reopened.status, 'Reopened')
  assert.equal(reopened.resolutionImageUrl, null)
  assert.equal(reopened.previousResolutionImageUrl, '/uploads/after-fix-1.jpg')

  const resolved2 = await issueService.updateIssue(
    created.id,
    { status: 'AWAITING_CONFIRMATION' },
    staffActor,
    '/uploads/after-fix-2.jpg',
  )
  assert.equal(resolved2.resolutionImageUrl, '/uploads/after-fix-2.jpg')
  assert.equal(resolved2.previousResolutionImageUrl, '/uploads/after-fix-1.jpg')
})
