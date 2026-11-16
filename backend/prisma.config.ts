import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

/**
 * Prisma ORM 7 configuration.
 *
 * In v7 the datasource URL, migration path and seed command live here rather
 * than inside schema.prisma. Environment variables are not loaded
 * automatically any more, which is why `dotenv/config` is imported above.
 *
 * The database URL is read from backend/.env (git-ignored). It is never
 * printed by this file.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
})
