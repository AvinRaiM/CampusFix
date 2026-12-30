import { prisma } from '../config/database'
import type { Prisma } from '../generated/prisma/client'
import { issueVisibilityWhere } from '../lib/access'
import { ApiError } from '../lib/api-error'
import {
  buildLocation,
  toCommentDto,
  toIssueDetailDto,
  toIssueDto,
  toIssueEventDto,
} from '../lib/dto'
import type {
  CommentDto,
  IssueDetailDto,
  IssueDto,
  IssueEventDto,
} from '../lib/dto'
import { CATEGORY_TO_UI, PRIORITY_TO_UI, STATUS_TO_UI } from '../lib/enums'
import type { AppIssueStatus, AppPriority } from '../lib/enums'
import type { AuthenticatedUser } from '../types/express'
import { buildPaginationMeta, toSkipTake } from '../utils/pagination'
import type { PaginationMeta } from '../utils/pagination'
import { isUuid, parseTicketCode, toTicketCode } from '../utils/ticket-code'
import type {
  AddCommentInput,
  AssignIssueInput,
  CreateIssueInput,
  ListIssuesInput,
  UpdateIssueInput,
  VerifyResolutionInput,
} from '../validators/issue.schema'
import {
  notifyComplaintConfirmation,
  notifyComplaintStatusUpdate,
  notifyNewComplaint,
} from './emailService'
import {
  notifyIssueEvent,
  persistNotifications,
} from './notificationService'
import type { DbNotificationInput } from './notificationService'

const issueInclude = {
  reportedBy: {
    select: { id: true, fullName: true, usn: true, email: true, role: true },
  },
  assignedTeam: { select: { id: true, name: true, shortName: true } },
  assignedStaff: { select: { id: true, fullName: true } },
  resolvedBy: { select: { id: true, fullName: true } },
  previousResolvedBy: { select: { id: true, fullName: true } },
  reopenedBy: {
    select: { id: true, fullName: true, usn: true, role: true },
  },
} satisfies Prisma.IssueInclude

type IssueWithRelations = Prisma.IssueGetPayload<{ include: typeof issueInclude }>

export type IssueListResult = {
  items: IssueDto[]
  meta: PaginationMeta
}

function canViewIssue(issue: IssueWithRelations, user: AuthenticatedUser): boolean {
  if (user.role === 'ADMIN') return true
  if (user.role === 'STUDENT') return issue.reportedById === user.id

  return (
    issue.assignedStaffId === user.id ||
    (user.teamId !== null && issue.assignedTeamId === user.teamId)
  )
}

async function findAccessibleIssue(
  idOrCode: string,
  user: AuthenticatedUser,
): Promise<IssueWithRelations> {
  const value = idOrCode.trim()

  let where: Prisma.IssueWhereUniqueInput | null = null

  if (isUuid(value)) {
    where = { id: value }
  } else {
    const ticketNumber = parseTicketCode(value)
    if (ticketNumber !== null) where = { ticketNumber }
  }

  if (!where) {
    throw ApiError.notFound('Issue not found. Use a ticket code like CF-1042.')
  }

  const issue = await prisma.issue.findUnique({
    where,
    include: issueInclude,
  })

  if (!issue) throw ApiError.notFound('Issue not found')
  if (!canViewIssue(issue, user)) throw ApiError.notFound('Issue not found')

  return issue
}

const ORDER_BY: Record<
  ListIssuesInput['sort'],
  Prisma.IssueOrderByWithRelationInput[]
> = {
  newest: [{ createdAt: 'desc' }],
  oldest: [{ createdAt: 'asc' }],
  priority: [{ priority: 'desc' }, { createdAt: 'desc' }],
  due: [{ dueAt: 'asc' }, { createdAt: 'desc' }],
}

export async function listIssues(
  query: ListIssuesInput,
  user: AuthenticatedUser,
): Promise<IssueListResult> {
  const filters: Prisma.IssueWhereInput[] = [issueVisibilityWhere(user)]

  if (query.status) {
    if (query.status === 'CLOSED') {
      filters.push({ status: { in: ['CLOSED', 'RESOLVED'] } })
    } else {
      filters.push({ status: query.status })
    }
  }
  if (query.priority) filters.push({ priority: query.priority })
  if (query.category) filters.push({ category: query.category })
  if (query.building) {
    filters.push({ building: { contains: query.building } })
  }
  if (query.teamId) filters.push({ assignedTeamId: query.teamId })
  if (query.reportedById) filters.push({ reportedById: query.reportedById })
  if (query.assignedToMe) filters.push({ assignedStaffId: user.id })

  if (query.q) {
    filters.push({
      OR: [
        { title: { contains: query.q } },
        { description: { contains: query.q } },
        { building: { contains: query.q } },
        { roomNumber: { contains: query.q } },
      ],
    })
  }

  const where: Prisma.IssueWhereInput = { AND: filters }
  const { skip, take } = toSkipTake(query.page, query.limit)

  const [total, issues] = await prisma.$transaction([
    prisma.issue.count({ where }),
    prisma.issue.findMany({
      where,
      include: issueInclude,
      orderBy: ORDER_BY[query.sort],
      skip,
      take,
    }),
  ])

  return {
    items: issues.map((item) => toIssueDto(item, user.role)),
    meta: buildPaginationMeta(query.page, query.limit, total),
  }
}

export async function getIssue(
  idOrCode: string,
  user: AuthenticatedUser,
): Promise<IssueDetailDto> {
  const issue = await findAccessibleIssue(idOrCode, user)
  return toIssueDetailDto(issue, user.role)
}

export async function createIssue(
  input: CreateIssueInput,
  actor: AuthenticatedUser,
  imagePath: string | null,
): Promise<IssueDetailDto> {
  const normalizedRoom = input.roomNumber?.trim() || null

  const issue = await prisma.$transaction(async (tx) => {
    const duplicate = await tx.issue.findFirst({
      where: {
        building: input.building,
        roomNumber: normalizedRoom,
        category: input.category,
        title: input.title,
        status: {
          in: ['OPEN', 'IN_PROGRESS', 'REOPENED', 'AWAITING_CONFIRMATION'],
        },
      },
      select: { ticketNumber: true },
    })

    if (duplicate) {
      throw ApiError.conflict(
        `A matching active complaint (${toTicketCode(duplicate.ticketNumber)}) already exists for this location. Please track that ticket instead.`,
      )
    }

    const created = await tx.issue.create({
      data: {
        title: input.title,
        description: input.description,
        category: input.category,
        priority: input.priority,
        building: input.building,
        roomNumber: normalizedRoom,
        dueAt: input.dueAt ? new Date(input.dueAt) : null,
        imagePath,
        reportedById: actor.id,
      },
      include: issueInclude,
    })

    await tx.issueEvent.create({
      data: {
        issueId: created.id,
        actorId: actor.id,
        type: 'REPORTED',
        toStatus: 'OPEN',
        toPriority: created.priority,
        note: 'Issue reported',
      },
    })

    return created
  })

  const ticketCode = toTicketCode(issue.ticketNumber)
  let notifiedAdminIds: string[] = []

  // Notify active administrators strictly after the complaint is committed so
  // notification failures cannot roll back a valid student submission.
  try {
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN', isActive: true },
      select: { id: true },
    })

    if (admins.length > 0) {
      const location = buildLocation(issue)
      const categoryLabel = CATEGORY_TO_UI[issue.category]
      const statusLabel = STATUS_TO_UI[issue.status]
      notifiedAdminIds = admins.map((admin) => admin.id)

      await persistNotifications(
        prisma,
        admins.map((admin) => ({
          userId: admin.id,
          issueId: issue.id,
          type: 'COMPLAINT_CREATED',
          title: 'New Complaint Registered',
          message: `New ${categoryLabel} complaint (${ticketCode}) at ${location}. Status: ${statusLabel}.`,
          dedupeKey: `complaint-created:${issue.id}:${admin.id}`,
        })),
      )
    }
  } catch (err) {
    console.error('[notification] failed to create admin notifications:', err)
  }

  notifyIssueEvent({
    type: 'ISSUE_CREATED',
    issueId: issue.id,
    ticketCode,
    actorName: actor.fullName,
    recipientIds: notifiedAdminIds,
    summary: `New issue reported: ${issue.title}`,
  })

  void notifyNewComplaint(issue)
  void notifyComplaintConfirmation(issue)

  return toIssueDetailDto(issue, actor.role)
}

/**
 * Staff and admin transition rules.
 *
 * Neither staff nor admins may move an issue directly to CLOSED or modify an
 * issue currently in AWAITING_CONFIRMATION — closing or reopening requires the
 * original student's explicit verification via `/verify`.
 */
const ALLOWED_STAFF_TRANSITIONS: Record<AppIssueStatus, AppIssueStatus[]> = {
  OPEN: ['IN_PROGRESS', 'AWAITING_CONFIRMATION'],
  IN_PROGRESS: ['AWAITING_CONFIRMATION', 'OPEN'],
  REOPENED: ['IN_PROGRESS', 'AWAITING_CONFIRMATION'],
  AWAITING_CONFIRMATION: [],
  CLOSED: [],
  RESOLVED: [],
}

type EventDraft = {
  type:
    | 'REPORTED'
    | 'ASSIGNED'
    | 'STATUS_CHANGED'
    | 'PRIORITY_CHANGED'
    | 'COMMENTED'
    | 'REOPENED'
    | 'STUDENT_CONFIRMED'
  fromStatus?: AppIssueStatus | null
  toStatus?: AppIssueStatus | null
  fromPriority?: AppPriority | null
  toPriority?: AppPriority | null
  note?: string | null
}

export async function updateIssue(
  idOrCode: string,
  input: UpdateIssueInput,
  actor: AuthenticatedUser,
  resolutionImagePath?: string,
): Promise<IssueDetailDto> {
  if (actor.role !== 'STAFF' && actor.role !== 'ADMIN') {
    throw ApiError.forbidden('Only staff and admins can update an issue')
  }

  const issue = await findAccessibleIssue(idOrCode, actor)

  if (input.status === 'CLOSED') {
    throw ApiError.forbidden(
      'Only the original student can confirm resolution and close a complaint',
    )
  }

  // Normalise legacy RESOLVED status requests into AWAITING_CONFIRMATION so
  // resolving always requires student verification.
  const requestedStatus: AppIssueStatus | undefined =
    input.status === 'RESOLVED' ? 'AWAITING_CONFIRMATION' : input.status

  if (resolutionImagePath && requestedStatus !== 'AWAITING_CONFIRMATION') {
    throw ApiError.unprocessable(
      'An after-repair photo can only be attached when marking a complaint as resolved',
    )
  }

  const now = new Date()

  const { updated, previousStatus } = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM issues WHERE id = ${issue.id} FOR UPDATE`

    const locked = await tx.issue.findUnique({
      where: { id: issue.id },
      include: issueInclude,
    })

    if (!locked) {
      throw ApiError.notFound('Issue not found')
    }

    const data: Prisma.IssueUpdateInput = {}
    const events: EventDraft[] = []
    const notificationsToCreate: DbNotificationInput[] = []

    if (input.title !== undefined) data.title = input.title
    if (input.description !== undefined) data.description = input.description
    if (input.category !== undefined) data.category = input.category
    if (input.building !== undefined) data.building = input.building
    if (input.roomNumber !== undefined) data.roomNumber = input.roomNumber
    if (input.dueAt !== undefined) {
      data.dueAt = input.dueAt === null ? null : new Date(input.dueAt)
    }

    if (input.priority !== undefined && input.priority !== locked.priority) {
      data.priority = input.priority
      events.push({
        type: 'PRIORITY_CHANGED',
        fromPriority: locked.priority,
        toPriority: input.priority,
        note: `Priority changed from ${PRIORITY_TO_UI[locked.priority]} to ${PRIORITY_TO_UI[input.priority]}`,
      })
    }

    if (requestedStatus !== undefined && requestedStatus !== locked.status) {
      const allowed = ALLOWED_STAFF_TRANSITIONS[locked.status]
      if (!allowed.includes(requestedStatus)) {
        throw ApiError.unprocessable(
          `An issue cannot move from ${STATUS_TO_UI[locked.status]} to ${STATUS_TO_UI[requestedStatus]}`,
        )
      }

      data.status = requestedStatus

      if (requestedStatus === 'AWAITING_CONFIRMATION') {
        data.resolvedBy = { connect: { id: actor.id } }
        data.resolvedAt = now
        data.verificationStatus = 'PENDING'
        if (resolutionImagePath) {
          data.resolutionImagePath = resolutionImagePath
        }

        events.push({
          type: 'STATUS_CHANGED',
          fromStatus: locked.status,
          toStatus: 'AWAITING_CONFIRMATION',
          note: resolutionImagePath
            ? `Marked as resolved by ${actor.fullName} with after-repair photo; awaiting student confirmation`
            : `Marked as resolved by ${actor.fullName}; awaiting student confirmation`,
        })

        const location = buildLocation({
          building: input.building ?? locked.building,
          roomNumber:
            input.roomNumber !== undefined
              ? input.roomNumber
              : locked.roomNumber,
        })
        const problemDescription = input.description ?? locked.description

        notificationsToCreate.push({
          userId: locked.reportedById,
          issueId: locked.id,
          type: 'COMPLAINT_RESOLVED',
          title: 'Complaint Marked as Resolved',
          message: `Your complaint regarding ${problemDescription} in ${location} has been marked as resolved by the maintenance team.`,
          dedupeKey: `resolved:${locked.id}:${locked.reopenCount}:${locked.updatedAt.getTime()}`,
        })
      } else {
        events.push({
          type: 'STATUS_CHANGED',
          fromStatus: locked.status,
          toStatus: requestedStatus,
          note: `Status changed from ${STATUS_TO_UI[locked.status]} to ${STATUS_TO_UI[requestedStatus]}`,
        })
      }
    }

    const saved = await tx.issue.update({
      where: { id: locked.id },
      data,
      include: issueInclude,
    })

    if (events.length > 0) {
      await tx.issueEvent.createMany({
        data: events.map((event) => ({
          ...event,
          issueId: locked.id,
          actorId: actor.id,
        })),
      })
    }

    await persistNotifications(tx, notificationsToCreate)

    return { updated: saved, previousStatus: locked.status }
  })

  if (requestedStatus !== undefined && requestedStatus !== previousStatus) {
    notifyIssueEvent({
      type: 'ISSUE_STATUS_CHANGED',
      issueId: updated.id,
      ticketCode: toTicketCode(updated.ticketNumber),
      actorName: actor.fullName,
      recipientIds: [updated.reportedById],
      summary: `Status is now ${STATUS_TO_UI[updated.status]}`,
    })

    void notifyComplaintStatusUpdate(updated, updated.status)
  }

  return toIssueDetailDto(updated, actor.role)
}

/**
 * Original student verifies a staff-resolved complaint (`AWAITING_CONFIRMATION`),
 * either closing it (`FIXED -> CLOSED`) or reopening it (`NOT_FIXED -> REOPENED`).
 */
export async function verifyIssueResolution(
  idOrCode: string,
  input: VerifyResolutionInput,
  actor: AuthenticatedUser,
): Promise<IssueDetailDto> {
  if (actor.role !== 'STUDENT') {
    throw ApiError.forbidden(
      'Only the original reporting student can verify complaint resolution',
    )
  }

  const accessible = await findAccessibleIssue(idOrCode, actor)
  if (accessible.reportedById !== actor.id) {
    throw ApiError.notFound('Issue not found')
  }

  const now = new Date()

  const { updated, staffRecipients } = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM issues WHERE id = ${accessible.id} FOR UPDATE`

    const locked = await tx.issue.findUnique({
      where: { id: accessible.id },
      include: issueInclude,
    })

    if (!locked || locked.reportedById !== actor.id) {
      throw ApiError.notFound('Issue not found')
    }

    if (locked.status !== 'AWAITING_CONFIRMATION') {
      throw ApiError.unprocessable(
        `This complaint is currently ${STATUS_TO_UI[locked.status]} and is not awaiting student confirmation`,
      )
    }

    // Clear unread resolution verification prompts for this issue & student.
    await tx.notification.updateMany({
      where: {
        issueId: locked.id,
        userId: actor.id,
        type: 'COMPLAINT_RESOLVED',
        isRead: false,
      },
      data: { isRead: true, readAt: now },
    })

    const ticketCode = toTicketCode(locked.ticketNumber)
    const location = buildLocation(locked)

    if (input.decision === 'FIXED') {
      const saved = await tx.issue.update({
        where: { id: locked.id },
        data: {
          status: 'CLOSED',
          verificationStatus: 'CONFIRMED',
          confirmedAt: now,
        },
        include: issueInclude,
      })

      await tx.issueEvent.create({
        data: {
          issueId: locked.id,
          actorId: actor.id,
          type: 'STUDENT_CONFIRMED',
          fromStatus: 'AWAITING_CONFIRMATION',
          toStatus: 'CLOSED',
          note: input.reason
            ? `Student confirmed resolution: ${input.reason}`
            : 'Student confirmed that the problem is fixed',
        },
      })

      const staffIdsToNotify = Array.from(
        new Set(
          [locked.resolvedById, locked.assignedStaffId].filter(
            (id): id is string => Boolean(id),
          ),
        ),
      )

      await persistNotifications(
        tx,
        staffIdsToNotify.map((staffId) => ({
          userId: staffId,
          issueId: locked.id,
          type: 'COMPLAINT_CONFIRMED_CLOSED',
          title: 'Resolution Confirmed by Student',
          message: `${ticketCode} (${locked.title}) in ${location} was confirmed fixed by the student and is now Closed.`,
          dedupeKey: `confirmed:${locked.id}:${staffId}:${locked.reopenCount}`,
        })),
      )

      return { updated: saved, staffRecipients: staffIdsToNotify }
    }

    const nextReopenCount = locked.reopenCount + 1
    const saved = await tx.issue.update({
      where: { id: locked.id },
      data: {
        status: 'REOPENED',
        verificationStatus: 'REJECTED',
        previousResolvedBy: locked.resolvedById
          ? { connect: { id: locked.resolvedById } }
          : { disconnect: true },
        previousResolvedAt: locked.resolvedAt,
        previousResolutionImagePath:
          locked.resolutionImagePath ?? locked.previousResolutionImagePath,
        resolutionImagePath: null,
        reopenedBy: { connect: { id: actor.id } },
        reopenedAt: now,
        reopenCount: nextReopenCount,
      },
      include: issueInclude,
    })

    await tx.issueEvent.create({
      data: {
        issueId: locked.id,
        actorId: actor.id,
        type: 'REOPENED',
        fromStatus: 'AWAITING_CONFIRMATION',
        toStatus: 'REOPENED',
        note: input.reason
          ? `Reopened by student: ${input.reason}`
          : 'Reopened by student — problem not fixed',
      },
    })

    const staffRecipientSet = new Set<string>()
    if (locked.assignedStaffId) staffRecipientSet.add(locked.assignedStaffId)
    if (locked.resolvedById) staffRecipientSet.add(locked.resolvedById)

    if (locked.assignedTeamId) {
      const teamStaff = await tx.user.findMany({
        where: {
          role: 'STAFF',
          isActive: true,
          teamId: locked.assignedTeamId,
        },
        select: { id: true },
      })
      for (const member of teamStaff) {
        staffRecipientSet.add(member.id)
      }
    } else if (staffRecipientSet.size === 0) {
      const activeStaff = await tx.user.findMany({
        where: { role: 'STAFF', isActive: true },
        select: { id: true },
      })
      for (const member of activeStaff) {
        staffRecipientSet.add(member.id)
      }
    }

    staffRecipientSet.delete(actor.id)
    const staffIds = Array.from(staffRecipientSet)

    const notifications: DbNotificationInput[] = [
      {
        userId: actor.id,
        issueId: locked.id,
        type: 'COMPLAINT_REOPENED_CONFIRMATION',
        title: 'Complaint Reopened',
        message: `Your complaint ${ticketCode} regarding ${locked.description} in ${location} has been reopened for another maintenance attempt.`,
        dedupeKey: `reopen-student:${locked.id}:${nextReopenCount}`,
      },
      ...staffIds.map((staffId) => ({
        userId: staffId,
        issueId: locked.id,
        type: 'COMPLAINT_REOPENED_STAFF' as const,
        title: 'Complaint Reopened by Student',
        message: `${ticketCode} (${locked.title}) in ${location} was reopened by the student and requires another maintenance attempt.`,
        dedupeKey: `reopen-staff:${locked.id}:${staffId}:${nextReopenCount}`,
      })),
    ]

    await persistNotifications(tx, notifications)

    return { updated: saved, staffRecipients: staffIds }
  })

  notifyIssueEvent({
    type: 'ISSUE_STATUS_CHANGED',
    issueId: updated.id,
    ticketCode: toTicketCode(updated.ticketNumber),
    actorName: 'Student',
    recipientIds: staffRecipients,
    summary:
      input.decision === 'FIXED'
        ? 'Student confirmed resolution; complaint is now Closed'
        : 'Student reopened complaint for another maintenance attempt',
  })

  return toIssueDetailDto(updated, actor.role)
}

export async function assignIssue(
  idOrCode: string,
  input: AssignIssueInput,
  actor: AuthenticatedUser,
): Promise<IssueDetailDto> {
  if (actor.role !== 'ADMIN') {
    throw ApiError.forbidden('Only admins can assign issues')
  }

  const issue = await findAccessibleIssue(idOrCode, actor)

  const team = await prisma.team.findUnique({ where: { id: input.teamId } })
  if (!team || !team.isActive) {
    throw ApiError.unprocessable('The selected team does not exist or is inactive')
  }

  let staffName: string | null = null

  if (input.staffId) {
    const staff = await prisma.user.findUnique({
      where: { id: input.staffId },
      select: { fullName: true, role: true, isActive: true, teamId: true },
    })

    if (!staff || !staff.isActive || staff.role !== 'STAFF') {
      throw ApiError.unprocessable('The selected staff member is not an active staff account')
    }

    if (staff.teamId !== team.id) {
      throw ApiError.unprocessable('The selected staff member does not belong to that team')
    }

    staffName = staff.fullName
  }

  const now = new Date()

  const updated = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM issues WHERE id = ${issue.id} FOR UPDATE`

    await tx.assignment.updateMany({
      where: { issueId: issue.id, unassignedAt: null },
      data: { unassignedAt: now },
    })

    await tx.assignment.create({
      data: {
        issueId: issue.id,
        teamId: team.id,
        staffId: input.staffId ?? null,
        assignedById: actor.id,
        note: input.note ?? null,
      },
    })

    const saved = await tx.issue.update({
      where: { id: issue.id },
      data: {
        assignedTeamId: team.id,
        assignedStaffId: input.staffId ?? null,
        ...(input.dueAt !== undefined
          ? { dueAt: input.dueAt === null ? null : new Date(input.dueAt) }
          : {}),
      },
      include: issueInclude,
    })

    await tx.issueEvent.create({
      data: {
        issueId: issue.id,
        actorId: actor.id,
        type: 'ASSIGNED',
        note: staffName
          ? `Assigned to ${team.name} (${staffName})`
          : `Assigned to ${team.name}`,
      },
    })

    if (input.staffId) {
      const ticketCode = toTicketCode(saved.ticketNumber)
      const location = buildLocation(saved)
      await persistNotifications(tx, [
        {
          userId: input.staffId,
          issueId: saved.id,
          type: 'COMPLAINT_ASSIGNED',
          title: `New task assigned: ${ticketCode}`,
          message: `You were assigned "${saved.title}" at ${location} (${team.name}).`,
          dedupeKey: `assigned:${saved.id}:${input.staffId}:${now.getTime()}`,
        },
      ])
    }

    return saved
  })

  notifyIssueEvent({
    type: 'ISSUE_ASSIGNED',
    issueId: updated.id,
    ticketCode: toTicketCode(updated.ticketNumber),
    actorName: actor.fullName,
    recipientIds: input.staffId ? [input.staffId] : [],
    summary: staffName
      ? `Assigned to ${team.name} (${staffName})`
      : `Assigned to ${team.name}`,
  })

  return toIssueDetailDto(updated, actor.role)
}

export async function listComments(
  idOrCode: string,
  user: AuthenticatedUser,
): Promise<CommentDto[]> {
  const issue = await findAccessibleIssue(idOrCode, user)

  const comments = await prisma.comment.findMany({
    where: {
      issueId: issue.id,
      ...(user.role === 'STUDENT' ? { isInternal: false } : {}),
    },
    orderBy: { createdAt: 'asc' },
    include: {
      author: { select: { id: true, fullName: true, usn: true, role: true } },
    },
  })

  return comments.map((comment) => toCommentDto(comment, user.role))
}

export async function addComment(
  idOrCode: string,
  input: AddCommentInput,
  actor: AuthenticatedUser,
): Promise<CommentDto> {
  const issue = await findAccessibleIssue(idOrCode, actor)

  if (input.isInternal && actor.role === 'STUDENT') {
    throw ApiError.forbidden('Only staff and admins can add internal notes')
  }

  const comment = await prisma.$transaction(async (tx) => {
    const created = await tx.comment.create({
      data: {
        issueId: issue.id,
        authorId: actor.id,
        body: input.body,
        isInternal: input.isInternal,
      },
      include: {
        author: { select: { id: true, fullName: true, usn: true, role: true } },
      },
    })

    await tx.issueEvent.create({
      data: {
        issueId: issue.id,
        actorId: actor.id,
        type: 'COMMENTED',
        note: input.isInternal ? 'Internal note added' : 'Comment added',
      },
    })

    return created
  })

  notifyIssueEvent({
    type: 'ISSUE_COMMENTED',
    issueId: issue.id,
    ticketCode: toTicketCode(issue.ticketNumber),
    actorName: actor.role === 'STUDENT' ? 'Student' : actor.fullName,
    recipientIds: [issue.reportedById],
    summary: input.isInternal ? 'Internal note added' : 'New comment added',
  })

  return toCommentDto(comment, actor.role)
}

export async function getIssueHistory(
  idOrCode: string,
  user: AuthenticatedUser,
): Promise<IssueEventDto[]> {
  const issue = await findAccessibleIssue(idOrCode, user)

  const events = await prisma.issueEvent.findMany({
    where: { issueId: issue.id },
    orderBy: { createdAt: 'asc' },
    include: {
      actor: { select: { id: true, fullName: true, usn: true, role: true } },
    },
  })

  return events.map((event) => toIssueEventDto(event, user.role))
}

export async function attachImage(
  idOrCode: string,
  user: AuthenticatedUser,
  filename: string,
): Promise<IssueDetailDto> {
  const issue = await findAccessibleIssue(idOrCode, user)

  if (user.role === 'STAFF') {
    throw ApiError.forbidden(
      'Staff should attach resolution proof photos when resolving an issue',
    )
  }

  if (issue.status === 'CLOSED' || issue.status === 'RESOLVED') {
    throw ApiError.unprocessable('Closed complaints cannot be modified')
  }

  const updated = await prisma.issue.update({
    where: { id: issue.id },
    data: { imagePath: `/uploads/${filename}` },
    include: issueInclude,
  })

  return toIssueDetailDto(updated, user.role)
}

export async function claimIssue(
  idOrCode: string,
  actor: AuthenticatedUser,
): Promise<IssueDetailDto> {
  if (actor.role !== 'STAFF') {
    throw ApiError.forbidden('Only maintenance staff can claim a complaint')
  }

  const issue = await findAccessibleIssue(idOrCode, actor)
  const now = new Date()

  const updated = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM issues WHERE id = ${issue.id} FOR UPDATE`

    const locked = await tx.issue.findUnique({
      where: { id: issue.id },
      include: issueInclude,
    })

    if (!locked) {
      throw ApiError.notFound('Issue not found')
    }

    if (
      locked.status === 'CLOSED' ||
      locked.status === 'RESOLVED' ||
      locked.status === 'AWAITING_CONFIRMATION'
    ) {
      throw ApiError.unprocessable(
        'This complaint cannot be claimed in its current status',
      )
    }

    if (locked.assignedStaffId && locked.assignedStaffId !== actor.id) {
      throw ApiError.conflict(
        'This complaint is already assigned to another staff member',
      )
    }

    const nextTeamId = locked.assignedTeamId ?? actor.teamId
    if (!nextTeamId) {
      throw ApiError.unprocessable(
        'You must belong to a maintenance team to claim an unassigned complaint',
      )
    }

    const shouldStart =
      locked.status === 'OPEN' || locked.status === 'REOPENED'
    const nextStatus = shouldStart ? 'IN_PROGRESS' : locked.status

    await tx.assignment.updateMany({
      where: { issueId: locked.id, unassignedAt: null },
      data: { unassignedAt: now },
    })

    await tx.assignment.create({
      data: {
        issueId: locked.id,
        teamId: nextTeamId,
        staffId: actor.id,
        assignedById: actor.id,
        note: 'Claimed by staff member',
      },
    })

    const saved = await tx.issue.update({
      where: { id: locked.id },
      data: {
        assignedTeamId: nextTeamId,
        assignedStaffId: actor.id,
        status: nextStatus,
      },
      include: issueInclude,
    })

    await tx.issueEvent.create({
      data: {
        issueId: locked.id,
        actorId: actor.id,
        type: 'ASSIGNED',
        note: `Claimed by ${actor.fullName}`,
      },
    })

    if (shouldStart) {
      await tx.issueEvent.create({
        data: {
          issueId: locked.id,
          actorId: actor.id,
          type: 'STATUS_CHANGED',
          fromStatus: locked.status,
          toStatus: 'IN_PROGRESS',
          note: `Work started by ${actor.fullName}`,
        },
      })
    }

    return saved
  })

  return toIssueDetailDto(updated, actor.role)
}
