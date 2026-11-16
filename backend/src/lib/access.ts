import type { Prisma } from '../generated/prisma/client'
import type { AuthenticatedUser } from '../types/express'

/**
 * Row-level visibility rules, shared by the issue list and the dashboard so
 * both always agree on what a user is allowed to aggregate.
 */
export function issueVisibilityWhere(
  user: AuthenticatedUser,
): Prisma.IssueWhereInput {
  if (user.role === 'STUDENT') return { reportedById: user.id }

  if (user.role === 'STAFF') {
    if (user.teamId) {
      return {
        OR: [
          { assignedStaffId: user.id },
          { assignedTeamId: user.teamId },
        ],
      }
    }
    return { assignedStaffId: user.id }
  }

  return {}
}
