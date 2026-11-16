import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { PrismaClient } from '../generated/prisma/client'
import { env } from './env'

/**
 * Prisma ORM 7 requires an explicit driver adapter. `PrismaMariaDb` is Prisma's
 * MySQL driver adapter and receives the `mysql://` connection string from the
 * validated environment (the adapter rewrites the scheme for the MariaDB
 * driver internally).
 *
 * A single client instance is reused across the process. In development the
 * instance is cached on `globalThis` so `tsx watch` reloads do not leak
 * database connections.
 */
const adapter = new PrismaMariaDb(env.DATABASE_URL)

const createPrismaClient = () =>
  new PrismaClient({
    adapter,
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  })

const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createPrismaClient>
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

/** Verifies that the database is reachable. Used by the health endpoint. */
export async function checkDatabaseConnection(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`
}

export async function connectDatabase(): Promise<void> {
  await prisma.$connect()
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect()
}
