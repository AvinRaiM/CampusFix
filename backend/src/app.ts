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
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }),
)

function expandLocalDevOrigins(origins: string[]): string[] {
  const expanded = new Set<string>()
  const localDevPorts = new Set<string>()

  for (const origin of origins) {
    expanded.add(origin)

    try {
      const url = new URL(origin)
      const isLocalHost = url.hostname === 'localhost'
      const isLoopbackIp =
        url.hostname === '127.0.0.1' || url.hostname === '[::1]'

      if (isLocalHost || isLoopbackIp) {
        if (url.port) localDevPorts.add(url.port)

        for (const hostname of ['localhost', '127.0.0.1', '[::1]']) {
          const variant = new URL(origin)
          variant.hostname = hostname
          expanded.add(variant.origin)
        }
      }
    } catch {
      // Keep the configured origin as-is if it cannot be parsed.
    }
  }

  // Support common local Vite dev ports explicitly while keeping CORS restricted
  // to known local loopback origins.
  if (localDevPorts.has('5173') || localDevPorts.size > 0) {
    for (const port of ['5173', '5174', '5175', '5176']) {
      for (const hostname of ['localhost', '127.0.0.1', '[::1]']) {
        expanded.add(`http://${hostname}:${port}`)
      }
    }
  }

  return [...expanded]
}

const configuredOrigins = env.CLIENT_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

const allowedOrigins = isProduction
  ? configuredOrigins
  : expandLocalDevOrigins(configuredOrigins)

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
  express.static(path.resolve(uploadRoot), {
    maxAge: '1d',
    fallthrough: true,
    dotfiles: 'deny',
    index: false,
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Content-Security-Policy', "default-src 'none'")
    },
  }),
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
  try {
    await checkDatabaseConnection()
    res.json({
      data: {
        status: 'ok',
        service: 'campusfix-api',
        database: 'connected',
        time: new Date().toISOString(),
        uptimeSeconds: Math.round(process.uptime()),
      },
    })
  } catch {
    res.status(503).json({
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Database connection is currently unavailable',
      },
    })
  }
})

app.use('/api', apiRateLimiter, apiRouter)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
