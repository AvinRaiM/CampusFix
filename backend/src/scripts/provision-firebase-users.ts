import { randomBytes } from 'node:crypto'
import { prisma } from '../config/database'
import {
  isFirebaseConfigured,
  provisionFirebasePasswordUser,
} from '../lib/firebaseAdmin'
import { ROLE_TO_UI } from '../lib/enums'
import { notifyStaffInvitation } from '../services/emailService'

/**
 * Provision Firebase Authentication accounts for existing staff/admin users.
 *
 * Usage:
 *   npm run firebase:invite -- staff@campus.edu admin@campus.edu
 *
 * The script never prints or stores the generated placeholder password. It
 * creates the Firebase identity (if missing) and queues the normal invitation
 * email, whose "Set your password" link is the only way to choose a password.
 * The CampusFix database remains the source of truth for the role.
 */
async function main(): Promise<void> {
  const emails = process.argv
    .slice(2)
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)

  if (emails.length === 0) {
    console.error(
      'Usage: npm run firebase:invite -- <staff-or-admin-email> [more emails...]',
    )
    process.exitCode = 1
    return
  }

  if (!isFirebaseConfigured()) {
    console.error(
      'Firebase Admin is not configured. Set the FIREBASE_* values in backend/.env first.',
    )
    process.exitCode = 1
    return
  }

  for (const email of emails) {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { team: true },
    })

    if (!user) {
      console.warn(`- ${email}: no CampusFix user exists for this email.`)
      continue
    }

    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      console.warn(
        `- ${email}: role ${user.role} cannot use a staff/admin portal.`,
      )
      continue
    }

    if (!user.isActive) {
      console.warn(`- ${email}: account is disabled; activate it first.`)
      continue
    }

    try {
      const result = await provisionFirebasePasswordUser({
        email,
        password: randomBytes(32).toString('base64url'),
        displayName: user.fullName,
      })

      await notifyStaffInvitation({
        email,
        fullName: user.fullName,
        role: ROLE_TO_UI[user.role],
        teamName: user.team?.name ?? null,
      })

      console.log(
        `- ${email}: Firebase account ${result}; invitation queued.`,
      )
    } catch (error) {
      console.error(
        `- ${email}: failed —`,
        (error as { code?: string }).code ?? error,
      )
      process.exitCode = 1
    }
  }

  await prisma.$disconnect()
}

main().catch(async (error: unknown) => {
  console.error(error)
  await prisma.$disconnect()
  process.exitCode = 1
})
