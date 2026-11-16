import { prisma } from '../config/database'
import { issueVisibilityWhere } from '../lib/access'
import type { AuthenticatedUser } from '../types/express'
import { addUtcDays, startOfUtcDay, weekdayShort } from '../utils/datetime'

const MS_PER_DAY = 24 * 60 * 60 * 1000

export type StatusCountsDto = {
  total: number
  open: number
  inProgress: number
  resolved: number
}

export type WeeklyActivityPointDto = {
  day: string
  reported: number
  resolved: number
}

export type TeamWorkloadDto = {
  team: string
  assigned: number
  capacity: number
}

export type DashboardDto = {
  counts: StatusCountsDto
  weeklyActivity: WeeklyActivityPointDto[]
  teamWorkload: TeamWorkloadDto[]
}

/**
 * Dashboard aggregates are computed from real rows using the caller's
 * visibility scope. No synthetic history is added.
 *
 * - counts: all issues visible to the caller, grouped by status
 * - weeklyActivity: the last seven UTC days, reported by createdAt and
 *   resolved by resolvedAt
 * - teamWorkload: active (unresolved) issues per active team; students receive
 *   an empty list because team workload is an operations view
 */
export async function getDashboard(
  user: AuthenticatedUser,
): Promise<DashboardDto> {
  const scope = issueVisibilityWhere(user)

  const grouped = await prisma.issue.groupBy({
    by: ['status'],
    where: scope,
    _count: { _all: true },
  })

  const counts: StatusCountsDto = {
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
  }

  for (const row of grouped) {
    const value = row._count._all
    counts.total += value
    if (row.status === 'OPEN') counts.open = value
    if (row.status === 'IN_PROGRESS') counts.inProgress = value
    if (row.status === 'RESOLVED') counts.resolved = value
  }

  const today = startOfUtcDay(new Date())
  const windowStart = addUtcDays(today, -6)

  const activityRows = await prisma.issue.findMany({
    where: {
      AND: [
        scope,
        {
          OR: [
            { createdAt: { gte: windowStart } },
            { resolvedAt: { gte: windowStart } },
          ],
        },
      ],
    },
    select: { createdAt: true, resolvedAt: true },
  })

  const weeklyActivity: WeeklyActivityPointDto[] = Array.from(
    { length: 7 },
    (_, index) => {
      const date = addUtcDays(windowStart, index)
      return { day: weekdayShort(date), reported: 0, resolved: 0 }
    },
  )

  const dayIndex = (date: Date): number =>
    Math.round(
      (startOfUtcDay(date).getTime() - windowStart.getTime()) / MS_PER_DAY,
    )

  for (const row of activityRows) {
    const reportedIndex = dayIndex(row.createdAt)
    if (reportedIndex >= 0 && reportedIndex < weeklyActivity.length) {
      weeklyActivity[reportedIndex]!.reported += 1
    }

    if (row.resolvedAt) {
      const resolvedIndex = dayIndex(row.resolvedAt)
      if (resolvedIndex >= 0 && resolvedIndex < weeklyActivity.length) {
        weeklyActivity[resolvedIndex]!.resolved += 1
      }
    }
  }

  if (user.role === 'STUDENT') {
    return { counts, weeklyActivity, teamWorkload: [] }
  }

  const teamWhere = {
    isActive: true,
    ...(user.role === 'STAFF'
      ? { id: user.teamId ?? '00000000-0000-0000-0000-000000000000' }
      : {}),
  }

  const teams = await prisma.team.findMany({
    where: teamWhere,
    select: { id: true, shortName: true, capacity: true },
    orderBy: { shortName: 'asc' },
  })

  if (teams.length === 0) {
    return { counts, weeklyActivity, teamWorkload: [] }
  }

  const openByTeam = await prisma.issue.groupBy({
    by: ['assignedTeamId'],
    where: {
      assignedTeamId: { in: teams.map((team) => team.id) },
      status: { in: ['OPEN', 'IN_PROGRESS'] },
    },
    _count: { _all: true },
  })

  const openCounts = new Map(
    openByTeam.map((row) => [row.assignedTeamId, row._count._all]),
  )

  const teamWorkload: TeamWorkloadDto[] = teams.map((team) => ({
    team: team.shortName,
    assigned: openCounts.get(team.id) ?? 0,
    capacity: team.capacity,
  }))

  return { counts, weeklyActivity, teamWorkload }
}
