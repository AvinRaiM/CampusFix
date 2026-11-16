/**
 * Notification service — log-only stub.
 *
 * Stage 3 deliberately contains **no** email, SMS, push or third-party
 * notification integration. Every event that will eventually notify a user is
 * written to the server log in a predictable format so the future integration
 * has a single seam to grow from.
 *
 * To wire real notifications later, replace the body of `notifyIssueEvent`
 * (or add providers next to it). No controller or service needs to change.
 */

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
