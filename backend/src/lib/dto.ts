import type {
  Comment,
  Issue,
  IssueEvent,
  Team,
  User,
} from '../generated/prisma/client'
import {
  CATEGORY_TO_UI,
  PRIORITY_TO_UI,
  ROLE_TO_UI,
  STATUS_TO_UI,
} from './enums'
import type { UiCategory, UiIssueStatus, UiPriority, UiRole } from './enums'
import { formatDateTime, formatDue } from '../utils/datetime'
import { toTicketCode } from '../utils/ticket-code'

/**
 * Data transfer objects.
 *
 * The Stage 2 interface was built against a `DemoIssue` object. Rather than
 * reshaping the interface, the API returns exactly those fields (plus a few
 * extras on the detail endpoint). All translation from database enums to
 * display strings happens here, so services and controllers stay clean.
 */

/** Relations required to build an issue DTO. */
export type IssueRecord = Issue & {
  reportedBy: Pick<User, 'id' | 'fullName' | 'usn'>
  assignedTeam: Pick<Team, 'id' | 'name' | 'shortName'> | null
  assignedStaff?: Pick<User, 'id' | 'fullName'> | null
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
  /** Pre-formatted UTC label kept for existing consumers. */
  updated: string
  /** Machine-readable timestamp so clients can render local time. */
  updatedAt: string
  due?: string
  description: string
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
  createdAt: string
  updatedAt: string
  dueAt: string | null
  resolvedAt: string | null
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
  /** Best available label for the UI: full name, then USN. */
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

type UserWithTeam = User & {
  team?: Pick<Team, 'id' | 'name' | 'shortName'> | null
}

function buildLocation(issue: Pick<Issue, 'building' | 'roomNumber'>): string {
  return issue.roomNumber
    ? `${issue.building} · ${issue.roomNumber}`
    : issue.building
}

export function toIssueDto(issue: IssueRecord): IssueDto {
  const dto: IssueDto = {
    id: toTicketCode(issue.ticketNumber),
    title: issue.title,
    category: CATEGORY_TO_UI[issue.category],
    location: buildLocation(issue),
    status: STATUS_TO_UI[issue.status],
    priority: PRIORITY_TO_UI[issue.priority],
    reportedBy:
      issue.reportedBy.fullName ?? issue.reportedBy.usn ?? 'Student',
    assignee: issue.assignedTeam?.name ?? 'Unassigned',
    updated: formatDateTime(issue.updatedAt),
    updatedAt: issue.updatedAt.toISOString(),
    description: issue.description,
  }

  const due = formatDue(issue.dueAt)
  if (due) dto.due = due

  return dto
}

export function toIssueDetailDto(issue: IssueRecord): IssueDetailDto {
  return {
    ...toIssueDto(issue),
    uuid: issue.id,
    ticketNumber: issue.ticketNumber,
    building: issue.building,
    roomNumber: issue.roomNumber,
    imageUrl: issue.imagePath,
    reportedById: issue.reportedById,
    assignedTeamId: issue.assignedTeamId,
    assignedStaffId: issue.assignedStaffId,
    assignedStaffName: issue.assignedStaff?.fullName ?? null,
    createdAt: issue.createdAt.toISOString(),
    updatedAt: issue.updatedAt.toISOString(),
    dueAt: issue.dueAt?.toISOString() ?? null,
    resolvedAt: issue.resolvedAt?.toISOString() ?? null,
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
  author: Pick<User, 'id' | 'fullName' | 'usn' | 'role'>
}

export function toCommentDto(comment: CommentWithAuthor): CommentDto {
  return {
    id: comment.id,
    body: comment.body,
    isInternal: comment.isInternal,
    author: {
      id: comment.author.id,
      fullName:
        comment.author.fullName ?? comment.author.usn ?? 'Student',
      role: ROLE_TO_UI[comment.author.role],
    },
    createdAt: comment.createdAt.toISOString(),
    updatedAt: comment.updatedAt.toISOString(),
  }
}

type EventWithActor = IssueEvent & {
  actor: Pick<User, 'id' | 'fullName' | 'usn'> | null
}

export function toIssueEventDto(event: EventWithActor): IssueEventDto {
  return {
    id: event.id,
    type: event.type,
    note: event.note,
    fromStatus: event.fromStatus ? STATUS_TO_UI[event.fromStatus] : null,
    toStatus: event.toStatus ? STATUS_TO_UI[event.toStatus] : null,
    fromPriority: event.fromPriority ? PRIORITY_TO_UI[event.fromPriority] : null,
    toPriority: event.toPriority ? PRIORITY_TO_UI[event.toPriority] : null,
    actorName: event.actor
      ? (event.actor.fullName ?? event.actor.usn ?? 'Student')
      : null,
    createdAt: event.createdAt.toISOString(),
  }
}
