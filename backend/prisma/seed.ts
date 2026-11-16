/**
 * CampusFix development seed — small, clearly identified dataset.
 *
 * This is NOT production data and NOT a synthetic history. It contains the
 * sixteen tickets that the Stage 2 interface shows as demo data, plus the teams
 * and accounts needed to exercise every role. Timestamps are relative to the
 * moment the seed runs, so the dashboard's seven-day chart reflects real
 * records instead of hard-coded numbers.
 *
 * Usage:
 *   DATABASE_URL=... SEED_PASSWORD=... npm run db:seed
 *
 * The seed is repeatable: seeded tickets (by ticket number) are deleted and
 * recreated, while teams and accounts are upserted by their unique keys.
 * Passwords are read from SEED_PASSWORD and never printed or stored in source.
 */
import 'dotenv/config'
import { hash } from 'bcryptjs'
import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { PrismaClient } from '../src/generated/prisma/client'
import type {
  IssueCategory,
  IssueStatus,
  Priority,
} from '../src/generated/prisma/enums'

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error(
    'DATABASE_URL is required. Add it to backend/.env before seeding.',
  )
}

const seedPassword = process.env.SEED_PASSWORD ?? ''
if (seedPassword.length < 8) {
  throw new Error(
    'SEED_PASSWORD is required (minimum 8 characters). Add it to backend/.env; it is never printed.',
  )
}

const bcryptRounds = Number(process.env.BCRYPT_ROUNDS ?? 12)

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(connectionString),
})

const HOUR = 60 * 60 * 1000
const now = Date.now()
const hoursAgo = (hours: number) => new Date(now - hours * HOUR)
const hoursFromNow = (hours: number) => new Date(now + hours * HOUR)

type TeamSeed = {
  name: string
  shortName: string
  capacity: number
}

const teams: TeamSeed[] = [
  { name: 'Electrical team', shortName: 'Electrical', capacity: 6 },
  { name: 'Plumbing team', shortName: 'Plumbing', capacity: 5 },
  { name: 'Carpentry team', shortName: 'Carpentry', capacity: 4 },
  { name: 'IT support', shortName: 'IT support', capacity: 4 },
  { name: 'Housekeeping', shortName: 'Housekeeping', capacity: 4 },
  { name: 'Facilities team', shortName: 'Facilities', capacity: 4 },
]

type AccountSeed = {
  email: string
  fullName: string
  role: 'STUDENT' | 'STAFF' | 'ADMIN'
  teamName?: string
}

const accounts: AccountSeed[] = [
  { email: 'admin@campusfix.local', fullName: 'Morgan Reed', role: 'ADMIN' },
  {
    email: 'electrical@campusfix.local',
    fullName: 'Ethan Brooks',
    role: 'STAFF',
    teamName: 'Electrical team',
  },
  {
    email: 'plumbing@campusfix.local',
    fullName: 'Luis Ortega',
    role: 'STAFF',
    teamName: 'Plumbing team',
  },
  {
    email: 'carpentry@campusfix.local',
    fullName: 'Grace Lin',
    role: 'STAFF',
    teamName: 'Carpentry team',
  },
  {
    email: 'itsupport@campusfix.local',
    fullName: 'Noah Weber',
    role: 'STAFF',
    teamName: 'IT support',
  },
  {
    email: 'housekeeping@campusfix.local',
    fullName: 'Amara Okafor',
    role: 'STAFF',
    teamName: 'Housekeeping',
  },
  {
    email: 'facilities@campusfix.local',
    fullName: 'Sam Rivera',
    role: 'STAFF',
    teamName: 'Facilities team',
  },
  { email: 'alex@campusfix.local', fullName: 'Alex Johnson', role: 'STUDENT' },
  { email: 'priya@campusfix.local', fullName: 'Priya Shah', role: 'STUDENT' },
  { email: 'daniel@campusfix.local', fullName: 'Daniel Kim', role: 'STUDENT' },
  { email: 'sara@campusfix.local', fullName: 'Sara Ali', role: 'STUDENT' },
  { email: 'maya@campusfix.local', fullName: 'Maya Patel', role: 'STUDENT' },
]

type CommentSeed = {
  authorEmail: string
  body: string
  isInternal?: boolean
  hoursAgo: number
}

type IssueSeed = {
  ticketNumber: number
  title: string
  description: string
  category: IssueCategory
  priority: Priority
  status: IssueStatus
  building: string
  roomNumber: string | null
  reporterEmail: string
  teamName: string | null
  createdHoursAgo: number
  updatedHoursAgo: number
  /** Present only for RESOLVED issues. */
  resolvedHoursAgo?: number
  /** Positive = future deadline, negative = overdue. */
  dueInHours?: number
  comments?: CommentSeed[]
}

const issues: IssueSeed[] = [
  {
    ticketNumber: 1042,
    title: 'Flickering light in Lecture Hall B',
    description:
      'The tube light above the projector flickers constantly and sometimes turns off for several seconds.',
    category: 'ELECTRICAL',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    building: 'Main Building',
    roomNumber: 'LH-B',
    reporterEmail: 'alex@campusfix.local',
    teamName: 'Electrical team',
    createdHoursAgo: 30,
    updatedHoursAgo: 6,
    dueInHours: 10,
    comments: [
      {
        authorEmail: 'electrical@campusfix.local',
        body: 'Replacement tube is in stock. Fitting it tomorrow morning.',
        hoursAgo: 5,
      },
    ],
  },
  {
    ticketNumber: 1041,
    title: 'Water leak near hostel mess',
    description:
      'Water is pooling near the mess entrance and the floor becomes slippery during meal times.',
    category: 'PLUMBING',
    priority: 'HIGH',
    status: 'OPEN',
    building: 'Hostel A',
    roomNumber: 'Ground floor',
    reporterEmail: 'priya@campusfix.local',
    teamName: 'Plumbing team',
    createdHoursAgo: 34,
    updatedHoursAgo: 32,
    dueInHours: 2,
    comments: [
      {
        authorEmail: 'admin@campusfix.local',
        body: 'Area cordoned off and a plumber is en route.',
        hoursAgo: 31,
      },
    ],
  },
  {
    ticketNumber: 1038,
    title: 'Broken chair in Study Room 3',
    description:
      'One of the study chairs has a cracked backrest and is unstable when leaning back.',
    category: 'FURNITURE',
    priority: 'LOW',
    status: 'OPEN',
    building: 'Library',
    roomNumber: '2nd floor',
    reporterEmail: 'alex@campusfix.local',
    teamName: null,
    createdHoursAgo: 52,
    updatedHoursAgo: 50,
  },
  {
    ticketNumber: 1035,
    title: 'Replace broken window latch',
    description:
      'The window latch snapped and the window will not stay closed, making the lab insecure overnight.',
    category: 'ELECTRICAL',
    priority: 'HIGH',
    status: 'OPEN',
    building: 'Science Block',
    roomNumber: 'Room 12',
    reporterEmail: 'daniel@campusfix.local',
    teamName: 'Electrical team',
    createdHoursAgo: 60,
    updatedHoursAgo: 58,
    dueInHours: 30,
  },
  {
    ticketNumber: 1033,
    title: 'Projector not powering on',
    description:
      'The ceiling projector does not respond to the remote or the wall switch. Classes are using the whiteboard.',
    category: 'IT_NETWORK',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    building: 'CS Block',
    roomNumber: 'Lab 4',
    reporterEmail: 'sara@campusfix.local',
    teamName: 'IT support',
    createdHoursAgo: 70,
    updatedHoursAgo: 9,
    dueInHours: 20,
  },
  {
    ticketNumber: 1029,
    title: 'Leaking tap in washroom',
    description:
      'The second washbasin tap drips continuously and wastes water overnight.',
    category: 'PLUMBING',
    priority: 'MEDIUM',
    status: 'RESOLVED',
    building: 'Hostel A',
    roomNumber: 'Ground floor',
    reporterEmail: 'alex@campusfix.local',
    teamName: 'Plumbing team',
    createdHoursAgo: 120,
    updatedHoursAgo: 100,
    resolvedHoursAgo: 100,
  },
  {
    ticketNumber: 1024,
    title: 'Overflowing bins in cafeteria',
    description:
      'Bins near the serving counter were full before lunch and waste was collecting around them.',
    category: 'CLEANLINESS',
    priority: 'LOW',
    status: 'RESOLVED',
    building: 'Cafeteria',
    roomNumber: 'Main hall',
    reporterEmail: 'maya@campusfix.local',
    teamName: 'Housekeeping',
    createdHoursAgo: 140,
    updatedHoursAgo: 130,
    resolvedHoursAgo: 130,
  },
  {
    ticketNumber: 1019,
    title: 'Cracked desk in Room 204',
    description:
      'The desk surface has split along one edge and snags clothing when students sit down.',
    category: 'FURNITURE',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    building: 'Main Building',
    roomNumber: 'Room 204',
    reporterEmail: 'daniel@campusfix.local',
    teamName: 'Carpentry team',
    createdHoursAgo: 96,
    updatedHoursAgo: 20,
    dueInHours: 40,
  },
  {
    ticketNumber: 1017,
    title: 'Wi-Fi down in Lab 4',
    description:
      'Lab machines could not reach the campus network for most of the morning.',
    category: 'IT_NETWORK',
    priority: 'LOW',
    status: 'RESOLVED',
    building: 'CS Block',
    roomNumber: 'Lab 4',
    reporterEmail: 'sara@campusfix.local',
    teamName: 'IT support',
    createdHoursAgo: 150,
    updatedHoursAgo: 140,
    resolvedHoursAgo: 140,
  },
  {
    ticketNumber: 1012,
    title: 'Exposed wiring near stairs',
    description:
      'A wall conduit cover is missing and live wires are reachable from the handrail. Area is cordoned off.',
    category: 'ELECTRICAL',
    priority: 'URGENT',
    status: 'OPEN',
    building: 'Engineering Block',
    roomNumber: 'Stairwell',
    reporterEmail: 'priya@campusfix.local',
    teamName: 'Electrical team',
    createdHoursAgo: 12,
    updatedHoursAgo: 6,
    dueInHours: 3,
    comments: [
      {
        authorEmail: 'admin@campusfix.local',
        body: 'Do not touch the handrail until the circuit is isolated by the electrical team.',
        isInternal: true,
        hoursAgo: 5,
      },
    ],
  },
  {
    ticketNumber: 1008,
    title: 'Blocked drain in sports complex',
    description:
      'Water drains very slowly after showers and floods the changing area.',
    category: 'PLUMBING',
    priority: 'MEDIUM',
    status: 'RESOLVED',
    building: 'Sports Complex',
    roomNumber: 'Changing room',
    reporterEmail: 'maya@campusfix.local',
    teamName: 'Plumbing team',
    createdHoursAgo: 160,
    updatedHoursAgo: 150,
    resolvedHoursAgo: 150,
  },
  {
    ticketNumber: 1002,
    title: 'Broken projector screen mount',
    description:
      'The screen housing is loose on the left bracket and wobbles when lowered.',
    category: 'OTHER',
    priority: 'LOW',
    status: 'IN_PROGRESS',
    building: 'Main Building',
    roomNumber: 'Auditorium',
    reporterEmail: 'alex@campusfix.local',
    teamName: 'Facilities team',
    createdHoursAgo: 80,
    updatedHoursAgo: 24,
    dueInHours: 60,
  },
  {
    ticketNumber: 1045,
    title: 'Flickering corridor light',
    description:
      'The corridor light flickers after 8 PM, making the stair access hard to see.',
    category: 'FURNITURE',
    priority: 'MEDIUM',
    status: 'OPEN',
    building: 'Hostel B',
    roomNumber: 'Corridor 2',
    reporterEmail: 'alex@campusfix.local',
    teamName: 'Electrical team',
    createdHoursAgo: 20,
    updatedHoursAgo: 18,
  },
  {
    ticketNumber: 1050,
    title: 'Spill near water cooler',
    description:
      'A drink spill near the water cooler made the floor sticky and slippery.',
    category: 'CLEANLINESS',
    priority: 'LOW',
    status: 'RESOLVED',
    building: 'Library',
    roomNumber: 'Ground floor',
    reporterEmail: 'alex@campusfix.local',
    teamName: 'Housekeeping',
    createdHoursAgo: 60,
    updatedHoursAgo: 50,
    resolvedHoursAgo: 50,
  },
  {
    ticketNumber: 1052,
    title: 'Faulty wall socket in study pod',
    description:
      'The wall socket sparks when a charger is plugged in. The pod has been taken out of use.',
    category: 'ELECTRICAL',
    priority: 'MEDIUM',
    status: 'RESOLVED',
    building: 'Library',
    roomNumber: 'Study pod 6',
    reporterEmail: 'alex@campusfix.local',
    teamName: 'Electrical team',
    createdHoursAgo: 100,
    updatedHoursAgo: 90,
    resolvedHoursAgo: 90,
  },
  {
    ticketNumber: 1054,
    title: 'Ethernet port not working',
    description:
      'The ethernet port at workstation 14 does not detect a cable, while neighbouring ports work fine.',
    category: 'IT_NETWORK',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    building: 'CS Block',
    roomNumber: 'Lab 2',
    reporterEmail: 'alex@campusfix.local',
    teamName: 'IT support',
    createdHoursAgo: 8,
    updatedHoursAgo: 2,
    dueInHours: 24,
    comments: [
      {
        authorEmail: 'alex@campusfix.local',
        body: 'Tried a second cable and another wall port; still no link.',
        hoursAgo: 1,
      },
    ],
  },
]

async function main(): Promise<void> {
  console.log('[seed] hashing the development password')
  const passwordHash = await hash(seedPassword, bcryptRounds)

  console.log('[seed] upserting teams')
  const teamIds = new Map<string, string>()
  for (const team of teams) {
    const row = await prisma.team.upsert({
      where: { name: team.name },
      update: {
        shortName: team.shortName,
        capacity: team.capacity,
        isActive: true,
      },
      create: {
        name: team.name,
        shortName: team.shortName,
        capacity: team.capacity,
      },
    })
    teamIds.set(team.name, row.id)
  }

  console.log('[seed] upserting accounts')
  const userIds = new Map<string, string>()
  for (const account of accounts) {
    const teamId = account.teamName
      ? (teamIds.get(account.teamName) ?? null)
      : null

    const row = await prisma.user.upsert({
      where: { email: account.email },
      update: {
        fullName: account.fullName,
        role: account.role,
        teamId,
        isActive: true,
        passwordHash,
      },
      create: {
        email: account.email,
        fullName: account.fullName,
        role: account.role,
        teamId,
        passwordHash,
      },
    })
    userIds.set(account.email, row.id)
  }

  const adminId = userIds.get('admin@campusfix.local')
  if (!adminId) throw new Error('Seed admin account was not created')

  const staffIdByTeam = new Map<string, string>()
  for (const account of accounts) {
    if (account.role === 'STAFF' && account.teamName) {
      const id = userIds.get(account.email)
      if (id) staffIdByTeam.set(account.teamName, id)
    }
  }

  const ticketNumbers = issues.map((issue) => issue.ticketNumber)

  console.log(`[seed] removing ${ticketNumbers.length} seeded tickets`)
  await prisma.issue.deleteMany({
    where: { ticketNumber: { in: ticketNumbers } },
  })

  console.log('[seed] creating tickets, history, comments and assignments')

  for (const seed of issues) {
    const reporterId = userIds.get(seed.reporterEmail)
    if (!reporterId) {
      throw new Error(`Unknown reporter email: ${seed.reporterEmail}`)
    }

    const teamId = seed.teamName ? (teamIds.get(seed.teamName) ?? null) : null
    const staffId = seed.teamName
      ? (staffIdByTeam.get(seed.teamName) ?? null)
      : null

    const createdAt = hoursAgo(seed.createdHoursAgo)
    const updatedAt = hoursAgo(seed.updatedHoursAgo)
    const resolvedAt =
      seed.resolvedHoursAgo !== undefined
        ? hoursAgo(seed.resolvedHoursAgo)
        : null
    const dueAt =
      seed.dueInHours !== undefined
        ? hoursFromNow(seed.dueInHours)
        : null

    const issue = await prisma.issue.create({
      data: {
        ticketNumber: seed.ticketNumber,
        title: seed.title,
        description: seed.description,
        category: seed.category,
        priority: seed.priority,
        status: seed.status,
        building: seed.building,
        roomNumber: seed.roomNumber,
        reportedById: reporterId,
        assignedTeamId: teamId,
        assignedStaffId: staffId,
        dueAt,
        resolvedAt,
        createdAt,
        updatedAt,
      },
    })

    const assignedAt = new Date(createdAt.getTime() + 45 * 60 * 1000)
    const inProgressAt = new Date(createdAt.getTime() + 2 * HOUR)

    await prisma.issueEvent.createMany({
      data: [
        {
          issueId: issue.id,
          actorId: reporterId,
          type: 'REPORTED',
          toStatus: 'OPEN',
          toPriority: seed.priority,
          note: 'Issue reported',
          createdAt,
        },
        ...(teamId
          ? [
              {
                issueId: issue.id,
                actorId: adminId,
                type: 'ASSIGNED' as const,
                note: `Assigned to ${seed.teamName}`,
                createdAt: assignedAt,
              },
            ]
          : []),
        ...(seed.status !== 'OPEN'
          ? [
              {
                issueId: issue.id,
                actorId: adminId,
                type: 'STATUS_CHANGED' as const,
                fromStatus: 'OPEN' as const,
                toStatus: 'IN_PROGRESS' as const,
                note: 'Status changed from Open to In progress',
                createdAt: inProgressAt,
              },
            ]
          : []),
        ...(seed.status === 'RESOLVED' && resolvedAt
          ? [
              {
                issueId: issue.id,
                actorId: adminId,
                type: 'STATUS_CHANGED' as const,
                fromStatus: 'IN_PROGRESS' as const,
                toStatus: 'RESOLVED' as const,
                note: 'Status changed from In progress to Resolved',
                createdAt: resolvedAt,
              },
            ]
          : []),
      ],
    })

    if (teamId) {
      await prisma.assignment.create({
        data: {
          issueId: issue.id,
          teamId,
          staffId,
          assignedById: adminId,
          assignedAt,
          unassignedAt: seed.status === 'RESOLVED' ? resolvedAt : null,
          note: 'Initial assignment',
        },
      })
    }

    for (const comment of seed.comments ?? []) {
      const authorId = userIds.get(comment.authorEmail)
      if (!authorId) {
        throw new Error(`Unknown comment author: ${comment.authorEmail}`)
      }

      const createdAtComment = hoursAgo(comment.hoursAgo)

      await prisma.comment.create({
        data: {
          issueId: issue.id,
          authorId,
          body: comment.body,
          isInternal: comment.isInternal ?? false,
          createdAt: createdAtComment,
          updatedAt: createdAtComment,
        },
      })

      await prisma.issueEvent.create({
        data: {
          issueId: issue.id,
          actorId: authorId,
          type: 'COMMENTED',
          note: comment.isInternal ? 'Internal note added' : 'Comment added',
          createdAt: createdAtComment,
        },
      })
    }
  }

  // Keep the auto-increment counter ahead of the preserved demo ticket
  // numbers so the next report becomes CF-1055. MySQL does not have
  // PostgreSQL's setval()/sequences; ALTER TABLE sets the next AUTO_INCREMENT
  // value. The interpolated number is a literal from this file, not user input.
  const highestTicket = Math.max(...ticketNumbers)
  await prisma.$executeRawUnsafe(
    `ALTER TABLE \`issues\` AUTO_INCREMENT = ${highestTicket + 1}`,
  )

  console.log(`[seed] done — ${issues.length} tickets, ${accounts.length} accounts`)
  console.log('[seed] next ticket number will be CF-1055')
  console.log(
    '[seed] sign in with the seeded emails and the password from SEED_PASSWORD',
  )
}

main()
  .catch((error) => {
    console.error('[seed] failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
