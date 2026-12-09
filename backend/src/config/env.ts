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

  /* ---------------------------------------------------------------------- */
  /* Firebase (optional)                                                     */
  /* ---------------------------------------------------------------------- */
  /* Firebase proves identity only. The CampusFix database remains the source */
  /* of truth for roles and authorization. When these values are absent the  */
  /* server still starts; Firebase sign-in returns a clear configuration     */
  /* error and emails fall back to the server log instead of being sent.     */
  FIREBASE_PROJECT_ID: z.string().trim().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().trim().optional(),
  /** Service-account private key. Literal "\n" sequences are normalised. */
  FIREBASE_PRIVATE_KEY: z.string().optional(),
  /** Alternative to the three values above: the full service-account JSON. */
  FIREBASE_SERVICE_ACCOUNT_JSON: z.string().optional(),
  /** Firestore collection read by the Trigger Email extension. */
  FIREBASE_MAIL_COLLECTION: z.string().trim().min(1).default('mail'),
  /** Require Firebase to report a verified email before portal sign-in. */
  FIREBASE_REQUIRE_VERIFIED_EMAIL: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),

  /* ---------------------------------------------------------------------- */
  /* Email notifications (optional)                                          */
  /* ---------------------------------------------------------------------- */
  EMAIL_FROM: z
    .string()
    .trim()
    .min(3)
    .default('CampusFix <no-reply@campusfix.local>'),
  EMAIL_REPLY_TO: z.string().trim().optional(),
  /** Public frontend URL used for links inside emails. */
  APP_URL: z.string().trim().url().optional(),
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
