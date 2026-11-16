import path from 'node:path'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import { checkDatabaseConnection } from './config/database'
import { env, isProduction } from './config/env'
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware'
import { apiRateLimiter } from './middleware/rateLimit'
import { uploadRoot } from './middleware/upload'
import apiRouter from './routes'

/**
 * Express application wiring. Kept separate from server.ts so the app can be
 * imported by tests or tooling without opening a port.
 */
const app = express()

// Respect the first proxy hop (most hosting platforms terminate TLS in front
// of the app). Required for correct client IPs in rate limiting.
app.set('trust proxy', 1)
app.disable('x-powered-by')

app.use(
  helmet({
    // Uploaded issue photos are served cross-origin to the Vite dev server.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
)

const allowedOrigins = env.CLIENT_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
)

app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

app.use(isProduction ? morgan('combined') : morgan('dev'))

// Locally uploaded issue photos. In production these would move to object
// storage; the API still returns ordinary URLs either way.
app.use(
  '/uploads',
  express.static(path.resolve(uploadRoot), { maxAge: '1d', fallthrough: true }),
)

app.get('/', (_req, res) => {
  res.json({
    data: {
      name: 'CampusFix API',
      version: '1.0.0',
      health: '/api/health',
    },
  })
})

app.get('/api/health', async (_req, res) => {
  await checkDatabaseConnection()
  res.json({
    data: {
      status: 'ok',
      service: 'campusfix-api',
      time: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
    },
  })
})

app.use('/api', apiRateLimiter, apiRouter)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
