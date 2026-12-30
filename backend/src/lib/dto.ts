import type {
  Comment,
  Issue,
  IssueEvent,
  Notification,
  Team,
  User,
} from '../generated/prisma/client'
import {
  CATEGORY_TO_UI,
  PRIORITY_TO_UI,
  ROLE_TO_UI,
  STATUS_TO_UI,
  VERIFICATION_TO_UI,
} from './enums'
import type {
  AppRole,
  UiCategory,
  UiIssueStatus,
  UiPriority,
  UiRole,
  UiVerificationStatus,
} from './enums'
import { formatDateTime, formatDue } from '../utils/datetime'
import { toTicketCode } from '../utils/ticket-code'

/** Relations required to build an issue DTO. */
export type IssueRecord = Issue & {
  reportedBy: Pick<User, 'id' | 'fullName' | 'usn' | 'role'>
  assignedTeam: Pick<Team, 'id' | 'name' | 'shortName'> | null
  assignedStaff?: Pick<User, 'id' | 'fullName'> | null
  resolvedBy?: Pick<User, 'id' | 'fullName'> | null
  previousResolvedBy?: Pick<User, 'id' | 'fullName'> | null
  reopenedBy?: Pick<User, 'id' | 'fullName' | 'usn' | 'role'> | null
}

export type IssueDto = {
  id: string
  title: string
  category: UiCategory
  location: string
  status: UiIssueStatus
  priority: UiPriority
  reportedBy: string
  assignee: string
  updated: string
  updatedAt: string
  due?: string
  description: string
  imageUrl: string | null
  resolutionImageUrl: string | null
  previousResolutionImageUrl: string | null
  verificationStatus: UiVerificationStatus
  reopenCount: number
  resolvedAt: string | null
  resolvedByName: string | null
  previousResolvedAt: string | null
  previousResolvedByName: string | null
  reopenedAt: string | null
  confirmedAt: string | null
}

export type IssueDetailDto = IssueDto & {
  uuid: string
  ticketNumber: number
  building: string
  roomNumber: string | null
  imageUrl: string | null
  reportedById: string
  assignedTeamId: string | null
  assignedStaffId: string | null
  assignedStaffName: string | null
  resolvedById: string | null
  previousResolvedById: string | null
  reopenedById: string | null
  reopenedByName: string | null
  createdAt: string
  updatedAt: string
  dueAt: string | null
}

export type TeamSummaryDto = {
  id: string
  name: string
  shortName: string
}

export type UserDto = {
  id: string
  email: string | null
  usn: string | null
  fullName: string | null
  displayName: string
  role: UiRole
  isActive: boolean
  team: TeamSummaryDto | null
  createdAt: string
}

export type TeamDto = TeamSummaryDto & {
  capacity: number
  isActive: boolean
  memberCount?: number
}

export type CommentDto = {
  id: string
  body: string
  isInternal: boolean
  author: {
    id: string
    fullName: string
    role: UiRole
  }
  createdAt: string
  updatedAt: string
}

export type IssueEventDto = {
  id: string
  type: IssueEvent['type']
  note: string | null
  fromStatus: UiIssueStatus | null
  toStatus: UiIssueStatus | null
  fromPriority: UiPriority | null
  toPriority: UiPriority | null
  actorName: string | null
  createdAt: string
}

export type NotificationDto = {
  id: string
  type: Notification['type']
  title: string
  message: string
  isRead: boolean
  readAt: string | null
  createdAt: string
  issue: {
    id: string
    uuid: string
    title: string
    description: string
    category: UiCategory
    location: string
    status: UiIssueStatus
    resolvedAt: string | null
    resolvedByName: string | null
    reopenCount: number
  }
}

type UserWithTeam = User & {
  team?: Pick<Team, 'id' | 'name' | 'shortName'> | null
}

export function buildLocation(
  issue: Pick<Issue, 'building' | 'roomNumber'>,
): string {
  return issue.roomNumber
    ? `${issue.building} · ${issue.roomNumber}`
    : issue.building
}

/**
 * Masks student USNs from maintenance staff while preserving display names
 * for students viewing their own tickets and for administrators.
 */
function safeActorDisplayName(
  actor: Pick<User, 'fullName' | 'usn' | 'role'> | null | undefined,
  viewerRole?: AppRole,
): string {
  if (!actor) return 'System'

  const fullName = actor.fullName?.trim() || null
  const usn = actor.usn?.trim() || null

  if (actor.role === 'STUDENT' && viewerRole === 'STAFF') {
    if (fullName && (!usn || fullName.toUpperCase() !== usn.toUpperCase())) {
      return fullName
    }
    return 'Student'
  }

  return fullName ?? usn ?? 'Student'
}

export function toIssueDto(
  issue: IssueRecord,
  viewerRole?: AppRole,
): IssueDto {
  const dto: IssueDto = {
    id: toTicketCode(issue.ticketNumber),
    title: issue.title,
    category: CATEGORY_TO_UI[issue.category],
    location: buildLocation(issue),
    status: STATUS_TO_UI[issue.status],
    priority: PRIORITY_TO_UI[issue.priority],
    reportedBy: safeActorDisplayName(issue.reportedBy, viewerRole),
    assignee: issue.assignedTeam?.name ?? 'Unassigned',
    updated: formatDateTime(issue.updatedAt),
    updatedAt: issue.updatedAt.toISOString(),
    description: issue.description,
    imageUrl: issue.imagePath,
    resolutionImageUrl: issue.resolutionImagePath,
    previousResolutionImageUrl: issue.previousResolutionImagePath,
    verificationStatus: VERIFICATION_TO_UI[issue.verificationStatus],
    reopenCount: issue.reopenCount,
    resolvedAt: issue.resolvedAt?.toISOString() ?? null,
    resolvedByName: issue.resolvedBy?.fullName ?? null,
    previousResolvedAt: issue.previousResolvedAt?.toISOString() ?? null,
    previousResolvedByName: issue.previousResolvedBy?.fullName ?? null,
    reopenedAt: issue.reopenedAt?.toISOString() ?? null,
    confirmedAt: issue.confirmedAt?.toISOString() ?? null,
  }

  const due = formatDue(issue.dueAt)
  if (due) dto.due = due

  return dto
}

export function toIssueDetailDto(
  issue: IssueRecord,
  viewerRole?: AppRole,
): IssueDetailDto {
  return {
    ...toIssueDto(issue, viewerRole),
    uuid: issue.id,
    ticketNumber: issue.ticketNumber,
    building: issue.building,
    roomNumber: issue.roomNumber,
    imageUrl: issue.imagePath,
    reportedById: viewerRole === 'STAFF' ? '' : issue.reportedById,
    assignedTeamId: issue.assignedTeamId,
    assignedStaffId: issue.assignedStaffId,
    assignedStaffName: issue.assignedStaff?.fullName ?? null,
    resolvedById: issue.resolvedById,
    previousResolvedById: issue.previousResolvedById,
    reopenedById: issue.reopenedById,
    reopenedByName: issue.reopenedBy
      ? safeActorDisplayName(issue.reopenedBy, viewerRole)
      : null,
    createdAt: issue.createdAt.toISOString(),
    updatedAt: issue.updatedAt.toISOString(),
    dueAt: issue.dueAt?.toISOString() ?? null,
  }
}

export function toTeamSummaryDto(
  team: Pick<Team, 'id' | 'name' | 'shortName'>,
): TeamSummaryDto {
  return { id: team.id, name: team.name, shortName: team.shortName }
}

export function toUserDto(user: UserWithTeam): UserDto {
  return {
    id: user.id,
    email: user.email,
    usn: user.usn,
    fullName: user.fullName,
    displayName: user.fullName ?? user.usn ?? 'CampusFix user',
    role: ROLE_TO_UI[user.role],
    isActive: user.isActive,
    team: user.team ? toTeamSummaryDto(user.team) : null,
    createdAt: user.createdAt.toISOString(),
  }
}

export function toTeamDto(
  team: Team & { _count?: { members?: number } },
): TeamDto {
  const dto: TeamDto = {
    ...toTeamSummaryDto(team),
    capacity: team.capacity,
    isActive: team.isActive,
  }

  if (team._count?.members !== undefined) {
    dto.memberCount = team._count.members
  }

  return dto
}

type CommentWithAuthor = Comment & {
  author: Pick<User, 'id' | 'fullName' | 'usn' | 'role'> | null
}

export function toCommentDto(
  comment: CommentWithAuthor,
  viewerRole?: AppRole,
): CommentDto {
  return {
    id: comment.id,
    body: comment.body,
    isInternal: comment.isInternal,
    author: comment.author
      ? {
          id: comment.author.id,
          fullName: safeActorDisplayName(comment.author, viewerRole),
          role: ROLE_TO_UI[comment.author.role],
        }
      : {
          id: 'deleted-user',
          fullName: 'Former staff',
          role: 'staff',
        },
    createdAt: comment.createdAt.toISOString(),
    updatedAt: comment.updatedAt.toISOString(),
  }
}

type EventWithActor = IssueEvent & {
  actor: Pick<User, 'id' | 'fullName' | 'usn' | 'role'> | null
}

export function toIssueEventDto(
  event: EventWithActor,
  viewerRole?: AppRole,
): IssueEventDto {
  return {
    id: event.id,
    type: event.type,
    note: event.note,
    fromStatus: event.fromStatus ? STATUS_TO_UI[event.fromStatus] : null,
    toStatus: event.toStatus ? STATUS_TO_UI[event.toStatus] : null,
    fromPriority: event.fromPriority ? PRIORITY_TO_UI[event.fromPriority] : null,
    toPriority: event.toPriority ? PRIORITY_TO_UI[event.toPriority] : null,
    actorName: event.actor
      ? safeActorDisplayName(event.actor, viewerRole)
      : null,
    createdAt: event.createdAt.toISOString(),
  }
}

type NotificationWithIssue = Notification & {
  issue: Pick<
    Issue,
    | 'id'
    | 'ticketNumber'
    | 'title'
    | 'description'
    | 'category'
    | 'building'
    | 'roomNumber'
    | 'status'
    | 'resolvedAt'
    | 'reopenCount'
  > & {
    resolvedBy: Pick<User, 'fullName'> | null
  }
}

export function toNotificationDto(
  notification: NotificationWithIssue,
): NotificationDto {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    isRead: notification.isRead,
    readAt: notification.readAt?.toISOString() ?? null,
    createdAt: notification.createdAt.toISOString(),
    issue: {
      id: toTicketCode(notification.issue.ticketNumber),
      uuid: notification.issue.id,
      title: notification.issue.title,
      description: notification.issue.description,
      category: CATEGORY_TO_UI[notification.issue.category],
      location: buildLocation(notification.issue),
      status: STATUS_TO_UI[notification.issue.status],
      resolvedAt: notification.issue.resolvedAt?.toISOString() ?? null,
      resolvedByName: notification.issue.resolvedBy?.fullName ?? null,
      reopenCount: notification.issue.reopenCount,
    },
  }
}
