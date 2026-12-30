import assert from 'node:assert/strict'
import test, { beforeEach } from 'node:test'
import { prisma } from '../src/config/database'
import * as issueService from '../src/services/issueService'
import * as notificationService from '../src/services/notificationService'
import type { AuthenticatedUser } from '../src/types/express'

type MockUser = {
  id: string
  usn: string | null
  email: string | null
  fullName: string | null
  role: 'STUDENT' | 'STAFF' | 'ADMIN'
  teamId: string | null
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

type MockNotification = {
  id: string
  userId: string
  issueId: string
  type:
    | 'COMPLAINT_RESOLVED'
    | 'COMPLAINT_REOPENED_CONFIRMATION'
    | 'COMPLAINT_REOPENED_STAFF'
    | 'COMPLAINT_CONFIRMED_CLOSED'
    | 'COMPLAINT_ASSIGNED'
    | 'COMPLAINT_CREATED'
  title: string
  message: string
  dedupeKey: string | null
  isRead: boolean
  readAt: Date | null
  createdAt: Date
}

const STUDENT_ID = '22222222-2222-4222-8222-222222222222'
const STAFF_ID = '33333333-3333-4333-8333-333333333333'
const ADMIN_1_ID = '44444444-4444-4444-8444-444444444444'
const ADMIN_2_ID = '55555555-5555-4555-8555-555555555555'
const INACTIVE_ADMIN_ID = '66666666-6666-4666-8666-666666666666'

const studentActor: AuthenticatedUser = {
  id: STUDENT_ID,
  email: 'private.student@campus.edu',
  usn: '4AL21CS099',
  fullName: 'Riya Sharma',
  role: 'STUDENT',
  teamId: null,
}

let users: MockUser[]
let issues: MockIssue[]
let notifications: MockNotification[]
let ticketSeq: number
let notifSeq: number
let shouldFailNotificationCreate: boolean

function hydrateIssue(issue: MockIssue) {
  const reportedBy = users.find((u) => u.id === issue.reportedById) ?? null
  return {
    ...issue,
    reportedBy: reportedBy
      ? {
          id: reportedBy.id,
          fullName: reportedBy.fullName,
          usn: reportedBy.usn,
          email: reportedBy.email,
          role: reportedBy.role,
        }
      : { id: STUDENT_ID, fullName: null, usn: null, email: null, role: 'STUDENT' as const },
    assignedTeam: null,
    assignedStaff: null,
    resolvedBy: null,
    previousResolvedBy: null,
    reopenedBy: null,
  }
}

function hydrateNotification(n: MockNotification) {
  const issue = issues.find((i) => i.id === n.issueId)!
  return {
    ...n,
    issue: {
      id: issue.id,
      ticketNumber: issue.ticketNumber,
      title: issue.title,
      description: issue.description,
      category: issue.category,
      building: issue.building,
      roomNumber: issue.roomNumber,
      status: issue.status,
      resolvedAt: issue.resolvedAt,
      reopenCount: issue.reopenCount,
      resolvedBy: null,
    },
  }
}

beforeEach(() => {
  ticketSeq = 2000
  notifSeq = 1
  shouldFailNotificationCreate = false

  users = [
    {
      id: STUDENT_ID,
      usn: '4AL21CS099',
      email: 'private.student@campus.edu',
      fullName: 'Riya Sharma',
      role: 'STUDENT',
      teamId: null,
      isActive: true,
    },
    {
      id: STAFF_ID,
      usn: null,
      email: 'tech@campus.edu',
      fullName: 'Tech Staff',
      role: 'STAFF',
      teamId: null,
      isActive: true,
    },
    {
      id: ADMIN_1_ID,
      usn: null,
      email: 'admin1@campus.edu',
      fullName: 'Admin One',
      role: 'ADMIN',
      teamId: null,
      isActive: true,
    },
    {
      id: ADMIN_2_ID,
      usn: null,
      email: 'admin2@campus.edu',
      fullName: 'Admin Two',
      role: 'ADMIN',
      teamId: null,
      isActive: true,
    },
    {
      id: INACTIVE_ADMIN_ID,
      usn: null,
      email: 'inactive@campus.edu',
      fullName: 'Old Admin',
      role: 'ADMIN',
      teamId: null,
      isActive: false,
    },
  ]
  issues = []
  notifications = []

  const txClient = {
    issue: {
      findFirst: async (args: {
        where: {
          building?: string
          roomNumber?: string | null
          category?: string
          title?: string
          status?: { in: string[] }
        }
      }) => {
        const match = issues.find(
          (i) =>
            i.building === args.where.building &&
            i.roomNumber === args.where.roomNumber &&
            i.category === args.where.category &&
            i.title === args.where.title &&
            (!args.where.status || args.where.status.in.includes(i.status)),
        )
        return match ? { ticketNumber: match.ticketNumber } : null
      },
      create: async (args: { data: Partial<MockIssue> }) => {
        ticketSeq += 1
        const now = new Date()
        const created: MockIssue = {
          id: `aaaaaaaa-aaaa-4aaa-8aaa-${String(ticketSeq).padStart(12, '0')}`,
          ticketNumber: ticketSeq,
          title: args.data.title!,
          description: args.data.description!,
          category: args.data.category!,
          priority: args.data.priority ?? 'MEDIUM',
          status: 'OPEN',
          building: args.data.building!,
          roomNumber: args.data.roomNumber ?? null,
          imagePath: args.data.imagePath ?? null,
          resolutionImagePath: null,
          previousResolutionImagePath: null,
          reportedById: args.data.reportedById!,
          assignedTeamId: null,
          assignedStaffId: null,
          resolvedById: null,
          previousResolvedById: null,
          reopenedById: null,
          verificationStatus: 'NONE',
          reopenCount: 0,
          dueAt: args.data.dueAt ?? null,
          resolvedAt: null,
          previousResolvedAt: null,
          confirmedAt: null,
          reopenedAt: null,
          createdAt: now,
          updatedAt: now,
        }
        issues.push(created)
        return hydrateIssue(created)
      },
    },
    issueEvent: {
      create: async () => ({ id: 'evt-1' }),
    },
  }

  Object.assign(prisma, {
    $transaction: async (arg: unknown) => {
      if (typeof arg === 'function') {
        return (arg as (tx: typeof txClient) => Promise<unknown>)(txClient)
      }
      return Promise.all(arg as Promise<unknown>[])
    },
    user: {
      findMany: async (args: {
        where?: { role?: string; isActive?: boolean }
      }) => {
        return users
          .filter(
            (u) =>
              (!args.where?.role || u.role === args.where.role) &&
              (args.where?.isActive === undefined || u.isActive === args.where.isActive),
          )
          .map((u) => ({ id: u.id }))
      },
    },
    notification: {
      createMany: async (args: {
        data: Array<{
          userId: string
          issueId: string
          type: MockNotification['type']
          title: string
          message: string
          dedupeKey?: string | null
        }>
        skipDuplicates?: boolean
      }) => {
        if (shouldFailNotificationCreate) {
          throw new Error('Transient notification DB outage')
        }
        let count = 0
        for (const item of args.data) {
          const exists =
            args.skipDuplicates &&
            item.dedupeKey &&
            notifications.some((n) => n.dedupeKey === item.dedupeKey)
          if (exists) continue
          notifications.push({
            id: `bbbbbbbb-bbbb-4bbb-8bbb-${String(notifSeq++).padStart(12, '0')}`,
            userId: item.userId,
            issueId: item.issueId,
            type: item.type,
            title: item.title,
            message: item.message,
            dedupeKey: item.dedupeKey ?? null,
            isRead: false,
            readAt: null,
            createdAt: new Date(),
          })
          count += 1
        }
        return { count }
      },
      findMany: async (args: { where: { userId: string } }) => {
        return notifications
          .filter((n) => n.userId === args.where.userId)
          .sort((a, b) => {
            if (a.isRead !== b.isRead) return Number(a.isRead) - Number(b.isRead)
            return b.createdAt.getTime() - a.createdAt.getTime()
          })
          .map(hydrateNotification)
      },
      count: async (args: { where: { userId: string; isRead?: boolean } }) => {
        return notifications.filter(
          (n) =>
            n.userId === args.where.userId &&
            (args.where.isRead === undefined || n.isRead === args.where.isRead),
        ).length
      },
      findFirst: async (args: { where: { id: string; userId: string } }) => {
        const match = notifications.find(
          (n) => n.id === args.where.id && n.userId === args.where.userId,
        )
        return match ? hydrateNotification(match) : null
      },
      update: async (args: {
        where: { id: string }
        data: { isRead: boolean; readAt: Date }
      }) => {
        const match = notifications.find((n) => n.id === args.where.id)!
        match.isRead = args.data.isRead
        match.readAt = args.data.readAt
        return hydrateNotification(match)
      },
      updateMany: async (args: {
        where: { userId: string; isRead?: boolean }
        data: { isRead: boolean; readAt: Date }
      }) => {
        let count = 0
        for (const n of notifications) {
          if (
            n.userId === args.where.userId &&
            (args.where.isRead === undefined || n.isRead === args.where.isRead)
          ) {
            n.isRead = args.data.isRead
            n.readAt = args.data.readAt
            count += 1
          }
        }
        return { count }
      },
    },
  })
})

test('createIssue notifies only active admins with privacy-safe details', async () => {
  const created = await issueService.createIssue(
    {
      title: 'Projector not turning on',
      description: 'HDMI and power button do not respond.',
      category: 'IT_NETWORK',
      priority: 'HIGH',
      building: 'Academic Block A',
      roomNumber: 'Room 304',
    },
    studentActor,
    null,
  )

  assert.equal(notifications.length, 2)
  assert.deepEqual(
    notifications.map((n) => n.userId).sort(),
    [ADMIN_1_ID, ADMIN_2_ID].sort(),
  )

  for (const n of notifications) {
    assert.equal(n.type, 'COMPLAINT_CREATED')
    assert.equal(n.title, 'New Complaint Registered')
    assert.match(n.message, /IT \/ Network/)
    assert.match(n.message, /Academic Block A · Room 304/)
    assert.match(n.message, /Open/)
    assert.match(n.message, new RegExp(created.id))
    assert.equal(n.isRead, false)
    // Must not leak student PII in notification preview
    assert.doesNotMatch(n.message, /4AL21CS099/i)
    assert.doesNotMatch(n.message, /Riya Sharma/i)
    assert.doesNotMatch(n.message, /private\.student@campus\.edu/i)
  }

  const admin1List = await notificationService.listUserNotifications(ADMIN_1_ID)
  assert.equal(admin1List.unreadCount, 1)
  assert.equal(admin1List.items[0].issue.category, 'IT / Network')
  assert.equal(admin1List.items[0].issue.location, 'Academic Block A · Room 304')
  assert.equal(admin1List.items[0].issue.status, 'Open')
  assert.ok(admin1List.items[0].createdAt)

  // Staff and students receive no admin new-complaint notification
  const staffList = await notificationService.listUserNotifications(STAFF_ID)
  assert.equal(staffList.items.length, 0)
  const inactiveList = await notificationService.listUserNotifications(INACTIVE_ADMIN_ID)
  assert.equal(inactiveList.items.length, 0)
})

test('each admin has independent read/unread state and cannot modify another admin notification', async () => {
  await issueService.createIssue(
    {
      title: 'Broken bench row 2',
      description: 'Weld snapped on the front right leg.',
      category: 'FURNITURE',
      priority: 'MEDIUM',
      building: 'Main Block',
      roomNumber: '201',
    },
    studentActor,
    null,
  )

  const admin1Before = await notificationService.listUserNotifications(ADMIN_1_ID)
  const admin2Before = await notificationService.listUserNotifications(ADMIN_2_ID)
  assert.equal(admin1Before.unreadCount, 1)
  assert.equal(admin2Before.unreadCount, 1)

  const admin1NotifId = admin1Before.items[0].id
  const admin2NotifId = admin2Before.items[0].id

  // Admin 2 must NOT be able to mark Admin 1's notification read
  await assert.rejects(
    () => notificationService.markNotificationRead(admin1NotifId, ADMIN_2_ID),
    /Notification not found/,
  )

  // Admin 1 marks their own notification read
  const updated = await notificationService.markNotificationRead(admin1NotifId, ADMIN_1_ID)
  assert.equal(updated.isRead, true)
  assert.ok(updated.readAt)

  // Admin 2's notification stays unread
  const admin1After = await notificationService.listUserNotifications(ADMIN_1_ID)
  const admin2After = await notificationService.listUserNotifications(ADMIN_2_ID)
  assert.equal(admin1After.unreadCount, 0)
  assert.equal(admin2After.unreadCount, 1)
  assert.equal(admin2After.items[0].id, admin2NotifId)
  assert.equal(admin2After.items[0].isRead, false)
})

test('duplicate notification creation is prevented via dedupeKey and duplicate complaints do not notify', async () => {
  const created = await issueService.createIssue(
    {
      title: 'Switchboard sparking',
      description: 'Spark observed when turning on fan switch.',
      category: 'ELECTRICAL',
      priority: 'URGENT',
      building: 'Science Block',
      roomNumber: '105',
    },
    studentActor,
    null,
  )

  assert.equal(notifications.length, 2)

  // Re-running persistNotifications with the same dedupeKey must skip duplicates
  await notificationService.persistNotifications(prisma, [
    {
      userId: ADMIN_1_ID,
      issueId: created.uuid,
      type: 'COMPLAINT_CREATED',
      title: 'New Complaint Registered',
      message: 'Duplicate attempt',
      dedupeKey: `complaint-created:${created.uuid}:${ADMIN_1_ID}`,
    },
  ])
  assert.equal(notifications.length, 2)

  // Duplicate active complaint submission is rejected and creates no extra notifications
  await assert.rejects(
    () =>
      issueService.createIssue(
        {
          title: 'Switchboard sparking',
          description: 'Same issue submitted again.',
          category: 'ELECTRICAL',
          priority: 'URGENT',
          building: 'Science Block',
          roomNumber: '105',
        },
        studentActor,
        null,
      ),
    /already exists/,
  )
  assert.equal(notifications.length, 2)
})

test('complaint submission still succeeds even if notification persistence fails transiently', async () => {
  shouldFailNotificationCreate = true

  const created = await issueService.createIssue(
    {
      title: 'Loose ceiling fan blade',
      description: 'Fan wobbles loudly at speed 3.',
      category: 'ELECTRICAL',
      priority: 'HIGH',
      building: 'Block C',
      roomNumber: '402',
    },
    studentActor,
    null,
  )

  assert.ok(created.uuid)
  assert.equal(issues.length, 1)
  assert.equal(notifications.length, 0)
})
