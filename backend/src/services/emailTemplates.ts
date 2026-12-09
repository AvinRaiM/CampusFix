import type {
  UiCategory,
  UiIssueStatus,
  UiPriority,
  UiRole,
} from '../lib/enums'

/**
 * CampusFix transactional email templates.
 *
 * All values are escaped before interpolation. Staff-facing complaint emails
 * intentionally never receive the reporting student's USN.
 */

export type EmailContent = {
  subject: string
  html: string
  text: string
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function locationLabel(building: string, roomNumber: string | null): string {
  return roomNumber ? `${building} · ${roomNumber}` : building
}

function layout(options: {
  preheader: string
  heading: string
  intro: string
  rows?: { label: string; value: string }[]
  bodyHtml?: string
  cta?: { label: string; url: string }
  footnote?: string
}): string {
  const { preheader, heading, intro, rows = [], bodyHtml, cta, footnote } =
    options

  const rowsHtml =
    rows.length > 0
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0;border-collapse:collapse;">${rows
          .map(
            (row) =>
              `<tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;width:38%;">${escapeHtml(
                row.label,
              )}</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;font-weight:600;">${escapeHtml(
                row.value,
              )}</td></tr>`,
          )
          .join('')}</table>`
      : ''

  const ctaHtml = cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 4px;"><tr><td style="border-radius:10px;background:#2563eb;"><a href="${escapeHtml(
        cta.url,
      )}" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">${escapeHtml(
        cta.label,
      )}</a></td></tr></table>`
    : ''

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(heading)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#eff6ff;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#334155;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(
      preheader,
    )}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#eff6ff;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;box-shadow:0 18px 40px -24px rgba(30,64,175,0.35);">
            <tr>
              <td style="background:linear-gradient(135deg,#2563eb,#1e40af);padding:22px 28px;">
                <table role="presentation" cellpadding="0" cellspacing="0"><tr>
                  <td style="width:34px;height:34px;border-radius:9px;background:rgba(255,255,255,0.16);text-align:center;font-size:18px;line-height:34px;">🏢</td>
                  <td style="padding-left:10px;font-size:18px;font-weight:700;letter-spacing:-0.02em;color:#ffffff;">CampusFix</td>
                </tr></table>
                <p style="margin:6px 0 0;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:rgba(255,255,255,0.72);">Smart campus maintenance</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <h1 style="margin:0 0 10px;font-size:21px;line-height:1.3;color:#0f172a;">${escapeHtml(
                  heading,
                )}</h1>
                <p style="margin:0;font-size:14px;line-height:1.65;color:#475569;">${escapeHtml(
                  intro,
                )}</p>
                ${rowsHtml}
                ${bodyHtml ?? ''}
                ${ctaHtml}
                ${
                  footnote
                    ? `<p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#64748b;">${escapeHtml(
                        footnote,
                      )}</p>`
                    : ''
                }
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px;border-top:1px solid #e2e8f0;background-color:#f8fafc;">
                <p style="margin:0;font-size:11px;line-height:1.6;color:#94a3b8;">This is an automated message from CampusFix. Please do not reply to this email.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

function rowsToText(rows: { label: string; value: string }[]): string {
  return rows.map((row) => `${row.label}: ${row.value}`).join('\n')
}

export type ComplaintEmailData = {
  ticketCode: string
  title: string
  category: UiCategory
  priority: UiPriority
  building: string
  roomNumber: string | null
  description: string
}

export function newComplaintEmail(
  issue: ComplaintEmailData,
  dashboardUrl: string,
): EmailContent {
  const location = locationLabel(issue.building, issue.roomNumber)
  const rows = [
    { label: 'Ticket', value: issue.ticketCode },
    { label: 'Title', value: issue.title },
    { label: 'Category', value: issue.category },
    { label: 'Location', value: location },
    { label: 'Priority', value: issue.priority },
  ]

  return {
    subject: 'CampusFix – New Classroom Maintenance Complaint',
    html: layout({
      preheader: `A new ${issue.category} complaint was reported at ${location}.`,
      heading: 'New maintenance complaint',
      intro:
        'A student has reported a new campus maintenance issue. Please review the details and assign it to the appropriate team.',
      rows,
      bodyHtml: `<div style="margin-top:20px;padding:14px 16px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;">
        <p style="margin:0 0 4px;font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;">Description</p>
        <p style="margin:0;font-size:14px;line-height:1.65;color:#334155;">${escapeHtml(
          issue.description,
        )}</p>
      </div>`,
      cta: { label: 'Open maintenance dashboard', url: dashboardUrl },
      footnote:
        'For student privacy, this notification deliberately excludes the reporting student’s USN.',
    }),
    text: [
      'CampusFix – New Classroom Maintenance Complaint',
      '',
      `Ticket: ${issue.ticketCode}`,
      `Title: ${issue.title}`,
      rowsToText(rows),
      '',
      'Description:',
      issue.description,
      '',
      `Open the maintenance dashboard: ${dashboardUrl}`,
      '',
      'For student privacy, this notification excludes the student USN.',
    ].join('\n'),
  }
}

export function complaintConfirmationEmail(
  issue: ComplaintEmailData,
  studentName: string,
  ticketUrl: string,
): EmailContent {
  const location = locationLabel(issue.building, issue.roomNumber)
  const rows = [
    { label: 'Ticket', value: issue.ticketCode },
    { label: 'Category', value: issue.category },
    { label: 'Location', value: location },
    { label: 'Status', value: 'Open' },
  ]

  return {
    subject: 'CampusFix – Your Complaint Has Been Registered',
    html: layout({
      preheader: `Your complaint ${issue.ticketCode} has been registered.`,
      heading: 'Your complaint has been registered',
      intro: `Hi ${studentName}, thank you for helping keep campus in good shape. We have registered your complaint and the maintenance team can now review it.`,
      rows,
      bodyHtml: `<div style="margin-top:20px;padding:14px 16px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;">
        <p style="margin:0 0 4px;font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;">Description</p>
        <p style="margin:0;font-size:14px;line-height:1.65;color:#334155;">${escapeHtml(
          issue.description,
        )}</p>
      </div>`,
      cta: { label: 'Track your complaint', url: ticketUrl },
      footnote:
        'You are receiving this email because you added it to your CampusFix student account.',
    }),
    text: [
      'CampusFix – Your Complaint Has Been Registered',
      '',
      `Hi ${studentName},`,
      'Your complaint has been registered and is now visible to the maintenance team.',
      '',
      rowsToText(rows),
      '',
      'Description:',
      issue.description,
      '',
      `Track your complaint: ${ticketUrl}`,
    ].join('\n'),
  }
}

export function statusUpdateEmail(
  issue: ComplaintEmailData,
  status: UiIssueStatus,
  studentName: string,
  ticketUrl: string,
): EmailContent {
  const location = locationLabel(issue.building, issue.roomNumber)
  const rows = [
    { label: 'Ticket', value: issue.ticketCode },
    { label: 'Category', value: issue.category },
    { label: 'Location', value: location },
    { label: 'New status', value: status },
  ]

  return {
    subject: 'CampusFix – Complaint Status Updated',
    html: layout({
      preheader: `Complaint ${issue.ticketCode} is now ${status}.`,
      heading: `Complaint status: ${status}`,
      intro: `Hi ${studentName}, the status of your complaint ${issue.ticketCode} has been updated by the maintenance team.`,
      rows,
      cta: { label: 'View complaint details', url: ticketUrl },
      footnote:
        'You are receiving this email because you added it to your CampusFix student account.',
    }),
    text: [
      'CampusFix – Complaint Status Updated',
      '',
      `Hi ${studentName},`,
      `The status of your complaint ${issue.ticketCode} is now ${status}.`,
      '',
      rowsToText(rows),
      '',
      `View complaint details: ${ticketUrl}`,
    ].join('\n'),
  }
}

export function staffInvitationEmail(options: {
  fullName: string | null
  email: string
  role: UiRole
  teamName: string | null
  loginUrl: string
  resetUrl: string | null
}): EmailContent {
  const { fullName, email, role, teamName, loginUrl, resetUrl } = options
  const roleLabel =
    role === 'admin' ? 'Administrator' : role === 'staff' ? 'Maintenance staff' : 'Student'
  const name = fullName?.trim() || email
  const rows = [
    { label: 'Sign-in email', value: email },
    { label: 'Role', value: roleLabel },
    ...(teamName ? [{ label: 'Team', value: teamName }] : []),
  ]

  return {
    subject: 'CampusFix – Staff Account Invitation',
    html: layout({
      preheader: 'Your CampusFix staff account has been created.',
      heading: 'Your CampusFix account is ready',
      intro: `Hi ${name}, an administrator has authorized you for CampusFix. You can now sign in to the ${roleLabel.toLowerCase()} portal using this email address and Google, or the password provided by your administrator.`,
      rows,
      cta: {
        label: resetUrl ? 'Set your password' : 'Open the CampusFix portal',
        url: resetUrl ?? loginUrl,
      },
      footnote: resetUrl
        ? 'This password setup link is time-limited and can only be used once. If it has expired, use the “Forgot password” link on the sign-in page.'
        : 'Use the “Forgot password” link on the sign-in page to choose a password.',
    }),
    text: [
      'CampusFix – Staff Account Invitation',
      '',
      `Hi ${name},`,
      `An administrator has authorized you for CampusFix as ${roleLabel}.`,
      '',
      rowsToText(rows),
      '',
      resetUrl
        ? `Set your password: ${resetUrl}`
        : `Open the portal: ${loginUrl}`,
    ].join('\n'),
  }
}
