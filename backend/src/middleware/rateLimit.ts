import rateLimit from 'express-rate-limit'
import { env } from '../config/env'

/**
 * Basic abuse protection.
 *
 * Authentication endpoints get a tighter budget; the rest of the API gets a
 * generous per-IP limit. Rate limiting is disabled while running the automated
 * test environment so repeated test logins are not throttled.
 */
const skip = () => env.NODE_ENV === 'test'

const tooManyRequests = {
  error: {
    code: 'TOO_MANY_REQUESTS',
    message: 'Too many requests. Please wait a moment and try again.',
  },
}

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: tooManyRequests,
  skip,
})

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: tooManyRequests,
  skip,
})
