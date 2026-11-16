import 'dotenv/config'
import { z } from 'zod'

/**
 * Environment configuration.
 *
 * Every value is validated once at boot so the server fails fast with a clear
 * message instead of throwing a confusing error later. Error output lists the
 * offending *keys* only — never the values, so secrets are not leaked to logs.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().max(65535).default(4000),

  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required (MySQL connection string)'),

  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET must be at least 32 characters long'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),

  CLIENT_ORIGIN: z.string().min(1).default('http://localhost:5173'),

  UPLOAD_DIR: z.string().min(1).default('./uploads'),
  MAX_UPLOAD_MB: z.coerce.number().int().positive().max(25).default(5),

  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.') || 'environment'}: ${issue.message}`)
    .join('\n')

  throw new Error(
    `Invalid environment configuration:\n${details}\n\n` +
      'Copy backend/.env.example to backend/.env and fill in the required values.',
  )
}

export const env = parsed.data
export const isProduction = env.NODE_ENV === 'production'
