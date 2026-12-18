import { env } from '../config/env'
import { prisma } from '../config/database'
import {
  generateFirebasePasswordResetLink,
  isFirebaseConfigured,
  queueFirestoreMail,
} from '../lib/firebaseAdmin'
import {
  CATEGORY_TO_UI,
  PRIORITY_TO_UI,
  STATUS_TO_UI,
} from '../lib/enums'
import type { AppCategory, AppIssueStatus, AppPriority, UiRole } from '../lib/enums'
import type { EmailContent } from './emailTemplates'
import {
  complaintConfirmationEmail,
  newComplaintEmail,
  staffInvitationEmail,
  statusUpdateEmail,
} from './emailTemplates'
import { toTicketCode } from '../utils/ticket-code'

/**
 * Email notification service.
 *
 * Delivery goes through the Firebase "Trigger Email" extension: documents are
 * written to a Firestore collection by the Admin SDK and the extension performs
 * SMTP delivery. When Firebase is not configured, messages are written to the
 * server log so local development still shows what would have been sent.
 *
 * Every public function is failure-tolerant. A notification problem must never
 * roll back a complaint, assignment, status change, or account creation.
 */

export type IssueEmailSource = {
  ticketNumber: number
  title: string
  category: AppCategory
  priority: AppPriority
  building: string
  roomNumber: string | null
  description: string
  reportedBy: { fullName: string | null; email: string | null }
}

function appBaseUrl(): string {
  const configured = env.APP_URL?.trim()
  if (configured) return configured.replace(/\/+$/, '')

  const fromClient = env.CLIENT_ORIGIN.split(',')[0]?.trim()
  return (fromClient || 'http://localhost:5173').replace(/\/+$/, '')
}

function ticketUrl(ticketCode: string): string {
  return `${appBaseUrl()}/track?code=${encodeURIComponent(ticketCode)}`
}

function complaintData(issue: IssueEmailSource) {
  return {
    ticketCode: toTicketCode(issue.ticketNumber),
    title: issue.title,
    category: CATEGORY_TO_UI[issue.category],
    priority: PRIORITY_TO_UI[issue.priority],
    building: issue.building,
    roomNumber: issue.roomNumber,
    description: issue.description,
  }
}

async function deliver(to: string, content: EmailContent): Promise<void> {
  if (!isFirebaseConfigured()) {
    console.log(
      `[email:log-only] ${new Date().toISOString()} ` +
        `to=${to.replace(/(.{2}).*(@.*)/, '$1***$2')} subject="${content.subject}"`,
    )
    return
  }

  await queueFirestoreMail({
    to,
    subject: content.subject,
    html: content.html,
    text: content.text,
  })

  console.log(
    `[email:queued] ${new Date().toISOString()} subject="${content.subject}"`,
  )
}

/**
 * Notifies every active maintenance staff member who has an email address.
 * The email contains the complaint category, building/classroom and
 * description, but never the reporting student's USN.
 */
export async function notifyNewComplaint(
  issue: IssueEmailSource,
): Promise<void> {
  try {
    const staff = await prisma.user.findMany({
      where: { role: 'STAFF', isActive: true, email: { not: null } },
      select: { email: true },
    })

    const recipients = [
      ...new Set(
        staff
          .map((member) => member.email?.trim().toLowerCase())
          .filter((email): email is string => Boolean(email)),
      ),
    ]

    if (recipients.length === 0) {
      console.log(
        '[email:skipped] No active staff email recipients for the new complaint notification.',
      )
      return
    }

    const content = newComplaintEmail(
      complaintData(issue),
      `${appBaseUrl()}/staff`,
    )

    await Promise.allSettled(recipients.map((email) => deliver(email, content)))
  } catch (error) {
    console.error(
      '[email] Failed to notify staff about a new complaint:',
      error instanceof Error ? error.message : error,
    )
  }
}

/** Sends a registration confirmation to the student only when they added an email. */
export async function notifyComplaintConfirmation(
  issue: IssueEmailSource,
): Promise<void> {
  const email = issue.reportedBy.email?.trim()
  if (!email) return

  try {
    const data = complaintData(issue)
    const content = complaintConfirmationEmail(
      data,
      issue.reportedBy.fullName?.trim() || 'there',
      ticketUrl(data.ticketCode),
    )
    await deliver(email, content)
  } catch (error) {
    console.error(
      '[email] Failed to send the student complaint confirmation:',
      error instanceof Error ? error.message : error,
    )
  }
}

/**
 * Sends an update when the complaint moves to In progress or Resolved. Other
 * transitions (reopening) intentionally stay in-app only.
 */
export async function notifyComplaintStatusUpdate(
  issue: IssueEmailSource,
  status: AppIssueStatus,
): Promise<void> {
  if (
    status !== 'IN_PROGRESS' &&
    status !== 'AWAITING_CONFIRMATION' &&
    status !== 'RESOLVED'
  ) {
    return
  }

  const email = issue.reportedBy.email?.trim()
  if (!email) return

  try {
    const data = complaintData(issue)
    const content = statusUpdateEmail(
      data,
      STATUS_TO_UI[status],
      issue.reportedBy.fullName?.trim() || 'there',
      ticketUrl(data.ticketCode),
    )
    await deliver(email, content)
  } catch (error) {
    console.error(
      '[email] Failed to send the complaint status update:',
      error instanceof Error ? error.message : error,
    )
  }
}

export async function notifyStaffInvitation(options: {
  email: string
  fullName: string | null
  role: UiRole
  teamName: string | null
}): Promise<void> {
  try {
    const loginPath = options.role === 'admin' ? '/admin/login' : '/staff/login'
    const loginUrl = `${appBaseUrl()}${loginPath}`
    const resetUrl = isFirebaseConfigured()
      ? await generateFirebasePasswordResetLink(options.email)
      : null

    const content = staffInvitationEmail({
      fullName: options.fullName,
      email: options.email,
      role: options.role,
      teamName: options.teamName,
      loginUrl,
      resetUrl,
    })

    await deliver(options.email, content)
  } catch (error) {
    console.error(
      '[email] Failed to send the staff invitation:',
      error instanceof Error ? error.message : error,
    )
  }
}
