/**
 * Response shapes returned by the CampusFix API.
 *
 * These mirror `backend/src/lib/dto.ts` exactly. Keeping them in one place
 * means the pages consume the real API contract instead of inventing fields.
 */

export type UiRole = 'student' | 'staff' | 'admin'

export type IssueStatus =
  | 'Open'
  | 'In progress'
  | 'Awaiting Student Confirmation'
  | 'Reopened'
  | 'Closed'

export type VerificationStatus = 'None' | 'Pending' | 'Confirmed' | 'Rejected'

export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent'

export type IssueCategory =
  | 'Electrical'
  | 'Plumbing'
  | 'Furniture'
  | 'Cleanliness'
  | 'IT / Network'
  | 'Other'

export type TeamSummary = {
  id: string
  name: string
  shortName: string
}

export type ApiUser = {
  id: string
  /** Staff/admin sign-in address; null for students who register with a USN. */
  email: string | null
  /** Student sign-in identifier; null for staff and admins. */
  usn: string | null
  fullName: string | null
  /** Best available UI label: full name, then USN. */
  displayName: string
  role: UiRole
  isActive: boolean
  team: TeamSummary | null
  createdAt: string
}

export type IssueDto = {
  id: string
  title: string
  category: IssueCategory
  location: string
  status: IssueStatus
  priority: Priority
  reportedBy: string
  assignee: string
  /** Server-formatted UTC label. Prefer `updatedAt` for local display. */
  updated: string
  /** ISO timestamp for rendering in the viewer's local time zone. */
  updatedAt: string
  due?: string
  description: string
  imageUrl?: string | null
  resolutionImageUrl?: string | null
  previousResolutionImageUrl?: string | null
  verificationStatus?: VerificationStatus
  reopenCount?: number
  resolvedAt?: string | null
  resolvedByName?: string | null
  previousResolvedAt?: string | null
  previousResolvedByName?: string | null
  reopenedAt?: string | null
  confirmedAt?: string | null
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
  resolvedById?: string | null
  previousResolvedById?: string | null
  reopenedById?: string | null
  reopenedByName?: string | null
  createdAt: string
  updatedAt: string
  dueAt: string | null
  resolvedAt: string | null
}

export type IssueEventType =
  | 'REPORTED'
  | 'ASSIGNED'
  | 'STATUS_CHANGED'
  | 'PRIORITY_CHANGED'
  | 'COMMENTED'
  | 'REOPENED'
  | 'STUDENT_CONFIRMED'

export type IssueEventDto = {
  id: string
  type: IssueEventType
  note: string | null
  fromStatus: IssueStatus | null
  toStatus: IssueStatus | null
  fromPriority: Priority | null
  toPriority: Priority | null
  actorName: string | null
  createdAt: string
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

export type TeamDto = TeamSummary & {
  capacity: number
  isActive: boolean
  memberCount?: number
}

export type UserDto = ApiUser

export type PaginationMeta = {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type NotificationType =
  | 'COMPLAINT_RESOLVED'
  | 'COMPLAINT_REOPENED_CONFIRMATION'
  | 'COMPLAINT_REOPENED_STAFF'
  | 'COMPLAINT_CONFIRMED_CLOSED'
  | 'COMPLAINT_ASSIGNED'
  | 'COMPLAINT_CREATED'

export type NotificationDto = {
  id: string
  type: NotificationType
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
    category: IssueCategory
    location: string
    status: IssueStatus
    resolvedAt: string | null
    resolvedByName: string | null
    reopenCount: number
  }
}

export type NotificationListDto = {
  items: NotificationDto[]
  unreadCount: number
}

export type DashboardCounts = {
  total: number
  open: number
  inProgress: number
  awaitingConfirmation?: number
  reopened?: number
  closed?: number
  resolved: number
}

export type DashboardWeeklyPoint = {
  day: string
  reported: number
  resolved: number
}

export type DashboardTeamWorkload = {
  team: string
  assigned: number
  capacity: number
}

export type DashboardDto = {
  counts: DashboardCounts
  weeklyActivity: DashboardWeeklyPoint[]
  teamWorkload: DashboardTeamWorkload[]
}
