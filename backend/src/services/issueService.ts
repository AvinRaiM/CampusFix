import { prisma } from '../config/database'
import type { Prisma } from '../generated/prisma/client'
import { issueVisibilityWhere } from '../lib/access'
import { ApiError } from '../lib/api-error'
import {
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
import { PRIORITY_TO_UI, STATUS_TO_UI } from '../lib/enums'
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
} from '../validators/issue.schema'
import {
  notifyComplaintConfirmation,
  notifyComplaintStatusUpdate,
  notifyNewComplaint,
} from './emailService'
import { notifyIssueEvent } from './notificationService'

const issueInclude = {
  reportedBy: { select: { id: true, fullName: true, usn: true, email: true } },
  assignedTeam: { select: { id: true, name: true, shortName: true } },
  assignedStaff: { select: { id: true, fullName: true } },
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

/**
 * Accepts either the UUID or the human ticket code ("CF-1042"). Inaccessible
 * issues return 404 rather than 403 so the endpoint does not confirm that an
 * issue exists for somebody else.
 */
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

  if (query.status) filters.push({ status: query.status })
  if (query.priority) filters.push({ priority: query.priority })
  if (query.category) filters.push({ category: query.category })
  if (query.building) {
    filters.push({ building: { contains: query.building } })
  }
  if (query.teamId) filters.push({ assignedTeamId: query.teamId })
  if (query.reportedById) filters.push({ reportedById: query.reportedById })
  if (query.assignedToMe) filters.push({ assignedStaffId: user.id })

  if (query.q) {
    // MySQL does not support Prisma's `mode: 'insensitive'`. The database uses
    // a case-insensitive utf8mb4 collation, so `contains` still matches
    // regardless of case.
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
    items: issues.map(toIssueDto),
    meta: buildPaginationMeta(query.page, query.limit, total),
  }
}

export async function getIssue(
  idOrCode: string,
  user: AuthenticatedUser,
): Promise<IssueDetailDto> {
  const issue = await findAccessibleIssue(idOrCode, user)
  return toIssueDetailDto(issue)
}

export async function createIssue(
  input: CreateIssueInput,
  actor: AuthenticatedUser,
  imagePath: string | null,
): Promise<IssueDetailDto> {
  const issue = await prisma.$transaction(async (tx) => {
    const created = await tx.issue.create({
      data: {
        title: input.title,
        description: input.description,
        category: input.category,
        priority: input.priority,
        building: input.building,
        roomNumber: input.roomNumber ?? null,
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

  notifyIssueEvent({
    type: 'ISSUE_CREATED',
    issueId: issue.id,
    ticketCode: toTicketCode(issue.ticketNumber),
    actorName: actor.fullName,
    summary: `New issue reported: ${issue.title}`,
  })

  // Fire-and-forget: email failures are handled and logged by the service.
  void notifyNewComplaint(issue)
  void notifyComplaintConfirmation(issue)

  return toIssueDetailDto(issue)
}

/**
 * Status can move forward one step, or an admin/staff member can resolve an
 * open issue directly. Resolved issues can be reopened.
 */
const ALLOWED_TRANSITIONS: Record<AppIssueStatus, AppIssueStatus[]> = {
  OPEN: ['IN_PROGRESS', 'RESOLVED'],
  IN_PROGRESS: ['RESOLVED', 'OPEN'],
  RESOLVED: ['OPEN'],
}

type EventDraft = {
  type:
    | 'REPORTED'
    | 'ASSIGNED'
    | 'STATUS_CHANGED'
    | 'PRIORITY_CHANGED'
    | 'COMMENTED'
    | 'REOPENED'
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
): Promise<IssueDetailDto> {
  if (actor.role !== 'STAFF' && actor.role !== 'ADMIN') {
    throw ApiError.forbidden('Only staff and admins can update an issue')
  }

  const issue = await findAccessibleIssue(idOrCode, actor)

  const data: Prisma.IssueUpdateInput = {}
  const events: EventDraft[] = []

  if (input.title !== undefined) data.title = input.title
  if (input.description !== undefined) data.description = input.description
  if (input.category !== undefined) data.category = input.category
  if (input.building !== undefined) data.building = input.building
  if (input.roomNumber !== undefined) data.roomNumber = input.roomNumber
  if (input.dueAt !== undefined) {
    data.dueAt = input.dueAt === null ? null : new Date(input.dueAt)
  }

  if (input.priority !== undefined && input.priority !== issue.priority) {
    data.priority = input.priority
    events.push({
      type: 'PRIORITY_CHANGED',
      fromPriority: issue.priority,
      toPriority: input.priority,
      note: `Priority changed from ${PRIORITY_TO_UI[issue.priority]} to ${PRIORITY_TO_UI[input.priority]}`,
    })
  }

  if (input.status !== undefined && input.status !== issue.status) {
    const allowed = ALLOWED_TRANSITIONS[issue.status]
    if (!allowed.includes(input.status)) {
      throw ApiError.unprocessable(
        `An issue cannot move from ${STATUS_TO_UI[issue.status]} to ${STATUS_TO_UI[input.status]}`,
      )
    }

    data.status = input.status
    data.resolvedAt = input.status === 'RESOLVED' ? new Date() : null

    const reopened = issue.status === 'RESOLVED' && input.status === 'OPEN'

    events.push({
      type: reopened ? 'REOPENED' : 'STATUS_CHANGED',
      fromStatus: issue.status,
      toStatus: input.status,
      note: `Status changed from ${STATUS_TO_UI[issue.status]} to ${STATUS_TO_UI[input.status]}`,
    })
  }

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.issue.update({
      where: { id: issue.id },
      data,
      include: issueInclude,
    })

    if (events.length > 0) {
      await tx.issueEvent.createMany({
        data: events.map((event) => ({
          ...event,
          issueId: issue.id,
          actorId: actor.id,
        })),
      })
    }

    return saved
  })

  if (input.status !== undefined && input.status !== issue.status) {
    notifyIssueEvent({
      type: 'ISSUE_STATUS_CHANGED',
      issueId: updated.id,
      ticketCode: toTicketCode(updated.ticketNumber),
      actorName: actor.fullName,
      recipientIds: [updated.reportedById],
      summary: `Status is now ${STATUS_TO_UI[updated.status]}`,
    })

    // Only In progress and Resolved produce an email; reopening stays in-app.
    void notifyComplaintStatusUpdate(updated, updated.status)
  }

  return toIssueDetailDto(updated)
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
    // MySQL has no partial unique index, so the "one active assignment per
    // issue" rule cannot be enforced that way. Close the previous active
    // assignment and lock the issue row first, which serialises concurrent
    // assignments to the same issue.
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

  return toIssueDetailDto(updated)
}

export async function listComments(
  idOrCode: string,
  user: AuthenticatedUser,
): Promise<CommentDto[]> {
  const issue = await findAccessibleIssue(idOrCode, user)

  const comments = await prisma.comment.findMany({
    where: {
      issueId: issue.id,
      // Internal notes are for staff and admins only.
      ...(user.role === 'STUDENT' ? { isInternal: false } : {}),
    },
    orderBy: { createdAt: 'asc' },
    include: {
      author: { select: { id: true, fullName: true, usn: true, role: true } },
    },
  })

  return comments.map(toCommentDto)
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
    actorName: actor.fullName,
    recipientIds: [issue.reportedById],
    summary: input.isInternal ? 'Internal note added' : 'New comment added',
  })

  return toCommentDto(comment)
}

export async function getIssueHistory(
  idOrCode: string,
  user: AuthenticatedUser,
): Promise<IssueEventDto[]> {
  const issue = await findAccessibleIssue(idOrCode, user)

  const events = await prisma.issueEvent.findMany({
    where: { issueId: issue.id },
    orderBy: { createdAt: 'asc' },
    include: { actor: { select: { id: true, fullName: true, usn: true } } },
  })

  return events.map(toIssueEventDto)
}

export async function attachImage(
  idOrCode: string,
  user: AuthenticatedUser,
  filename: string,
): Promise<IssueDetailDto> {
  const issue = await findAccessibleIssue(idOrCode, user)

  const updated = await prisma.issue.update({
    where: { id: issue.id },
    data: { imagePath: `/uploads/${filename}` },
    include: issueInclude,
  })

  return toIssueDetailDto(updated)
}
