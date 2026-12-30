import { prisma } from '../config/database'
import type { Prisma } from '../generated/prisma/client'
import { ApiError } from '../lib/api-error'
import { toNotificationDto } from '../lib/dto'
import type { NotificationDto } from '../lib/dto'
import { isUuid } from '../utils/ticket-code'

export type NotificationType =
  | 'ISSUE_CREATED'
  | 'ISSUE_ASSIGNED'
  | 'ISSUE_STATUS_CHANGED'
  | 'ISSUE_COMMENTED'

export type NotificationPayload = {
  type: NotificationType
  issueId: string
  ticketCode: string
  actorName: string
  /** User ids that should be notified. Empty means "no recipient resolved". */
  recipientIds?: string[]
  summary: string
}

export type DbNotificationInput = {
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
  dedupeKey: string
}

export type NotificationListResult = {
  items: NotificationDto[]
  unreadCount: number
}

const notificationInclude = {
  issue: {
    select: {
      id: true,
      ticketNumber: true,
      title: true,
      description: true,
      category: true,
      building: true,
      roomNumber: true,
      status: true,
      resolvedAt: true,
      reopenCount: true,
      resolvedBy: { select: { fullName: true } },
    },
  },
} satisfies Prisma.NotificationInclude

export function notifyIssueEvent(payload: NotificationPayload): void {
  const recipients =
    payload.recipientIds && payload.recipientIds.length > 0
      ? payload.recipientIds.join(', ')
      : 'none'

  console.log(
    `[notification:${payload.type}] ${new Date().toISOString()} ` +
      `ticket=${payload.ticketCode} actor="${payload.actorName}" ` +
      `recipients=${recipients} :: ${payload.summary}`,
  )
}

/**
 * Persists notifications inside an active Prisma transaction (or directly
 * against the root Prisma client) while preventing duplicates via the unique
 * `dedupeKey` constraint.
 */
export async function persistNotifications(
  db: Pick<Prisma.TransactionClient, 'notification'>,
  records: DbNotificationInput[],
): Promise<void> {
  if (records.length === 0) return

  await db.notification.createMany({
    data: records.map((record) => ({
      userId: record.userId,
      issueId: record.issueId,
      type: record.type,
      title: record.title,
      message: record.message,
      dedupeKey: record.dedupeKey,
    })),
    skipDuplicates: true,
  })
}

export async function listUserNotifications(
  userId: string,
): Promise<NotificationListResult> {
  const [items, unreadCount] = await prisma.$transaction([
    prisma.notification.findMany({
      where: { userId },
      orderBy: [{ isRead: 'asc' }, { createdAt: 'desc' }],
      take: 40,
      include: notificationInclude,
    }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
  ])

  return {
    items: items.map(toNotificationDto),
    unreadCount,
  }
}

export async function markNotificationRead(
  notificationId: string,
  userId: string,
): Promise<NotificationDto> {
  if (!isUuid(notificationId)) {
    throw ApiError.notFound('Notification not found')
  }

  const existing = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
    include: notificationInclude,
  })

  if (!existing) {
    throw ApiError.notFound('Notification not found')
  }

  if (existing.isRead) {
    return toNotificationDto(existing)
  }

  const updated = await prisma.notification.update({
    where: { id: existing.id },
    data: { isRead: true, readAt: new Date() },
    include: notificationInclude,
  })

  return toNotificationDto(updated)
}

export async function markAllNotificationsRead(userId: string): Promise<number> {
  const result = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  })
  return result.count
}
