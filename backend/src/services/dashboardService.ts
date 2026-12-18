import { prisma } from '../config/database'
import { issueVisibilityWhere } from '../lib/access'
import type { AuthenticatedUser } from '../types/express'
import { addUtcDays, startOfUtcDay, weekdayShort } from '../utils/datetime'

const MS_PER_DAY = 24 * 60 * 60 * 1000

export type StatusCountsDto = {
  total: number
  open: number
  inProgress: number
  awaitingConfirmation: number
  reopened: number
  closed: number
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
    awaitingConfirmation: 0,
    reopened: 0,
    closed: 0,
    resolved: 0,
  }

  for (const row of grouped) {
    const value = row._count._all
    counts.total += value
    if (row.status === 'OPEN') counts.open += value
    if (row.status === 'IN_PROGRESS') counts.inProgress += value
    if (row.status === 'AWAITING_CONFIRMATION') {
      counts.awaitingConfirmation += value
    }
    if (row.status === 'REOPENED') counts.reopened += value
    if (row.status === 'CLOSED' || row.status === 'RESOLVED') {
      counts.closed += value
      counts.resolved += value
    }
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
            { confirmedAt: { gte: windowStart } },
          ],
        },
      ],
    },
    select: { createdAt: true, resolvedAt: true, confirmedAt: true },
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

    const doneAt = row.confirmedAt ?? row.resolvedAt
    if (doneAt) {
      const resolvedIndex = dayIndex(doneAt)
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
      status: { in: ['OPEN', 'IN_PROGRESS', 'REOPENED'] },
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
