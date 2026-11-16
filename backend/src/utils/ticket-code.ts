/**
 * Ticket codes.
 *
 * Internally an issue is identified by a UUID plus a sequential ticket number.
 * Externally it is shown as `CF-<number>` — the same format the frontend demo
 * data and the "Track an issue" page already use ("CF-1042").
 */
const CODE_PREFIX = 'CF-'

export function toTicketCode(ticketNumber: number): string {
  return `${CODE_PREFIX}${ticketNumber}`
}

export function parseTicketCode(value: string): number | null {
  const match = value.trim().match(/^CF-(\d{1,9})$/i)
  if (!match?.[1]) return null

  const parsed = Number(match[1])
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value.trim(),
  )
}
