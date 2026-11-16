/**
 * Date helpers.
 *
 * All API timestamps are handled in UTC so that responses are stable
 * regardless of the machine's local time zone. The display strings match the
 * formats used by the Stage 2 interface, e.g. "Mar 12, 11:30".
 */

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

const MS_PER_DAY = 24 * 60 * 60 * 1000

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** "Mar 12, 11:30" */
export function formatDateTime(date: Date): string {
  const month = MONTHS[date.getUTCMonth()]
  const day = date.getUTCDate()
  const hours = pad(date.getUTCHours())
  const minutes = pad(date.getUTCMinutes())
  return `${month} ${day}, ${hours}:${minutes}`
}

/** "Mar 12" */
export function formatMonthDay(date: Date): string {
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`
}

/** "4:00 PM" */
export function formatTime12(date: Date): string {
  const hours = date.getUTCHours()
  const minutes = pad(date.getUTCMinutes())
  const suffix = hours >= 12 ? 'PM' : 'AM'
  const displayHour = hours % 12 === 0 ? 12 : hours % 12
  return `${displayHour}:${minutes} ${suffix}`
}

/** "Sun", "Mon", ... in UTC. */
export function weekdayShort(date: Date): string {
  return WEEKDAYS[date.getUTCDay()]
}

export function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  )
}

export function addUtcDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY)
}

/**
 * Human-friendly deadline label used by the issue DTO:
 *   overdue  -> "Overdue"
 *   today    -> "Today, 4:00 PM"
 *   tomorrow -> "Tomorrow"
 *   later    -> "Mar 20"
 */
export function formatDue(dueAt: Date | null, now: Date = new Date()): string | undefined {
  if (!dueAt) return undefined

  const diffDays = Math.round(
    (startOfUtcDay(dueAt).getTime() - startOfUtcDay(now).getTime()) / MS_PER_DAY,
  )

  if (diffDays < 0) return 'Overdue'
  if (diffDays === 0) return `Today, ${formatTime12(dueAt)}`
  if (diffDays === 1) return 'Tomorrow'
  return formatMonthDay(dueAt)
}
