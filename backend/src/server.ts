import app from './app'
import { connectDatabase, disconnectDatabase } from './config/database'
import { env } from './config/env'

/**
 * Process entry point.
 *
 * Boot order: validate environment (imported from config/env), connect to
 * MySQL, then start listening. Shutdown closes the HTTP server first so
 * in-flight requests can finish, then releases database connections.
 */
async function main(): Promise<void> {
  await connectDatabase()

  const server = app.listen(env.PORT, () => {
    console.log(`[api] CampusFix API listening on http://localhost:${env.PORT}`)
    console.log(`[api] Environment: ${env.NODE_ENV}`)
  })

  let shuttingDown = false

  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return
    shuttingDown = true

    console.log(`[api] ${signal} received — shutting down`)

    // Force-exit if a connection refuses to close.
    const forceExit = setTimeout(() => {
      console.error('[api] shutdown timed out')
      process.exit(1)
    }, 10_000)
    forceExit.unref()

    try {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()))
      })
      await disconnectDatabase()
      console.log('[api] shutdown complete')
      process.exit(0)
    } catch (error) {
      console.error('[api] shutdown failed:', error)
      process.exit(1)
    }
  }

  process.on('SIGINT', () => void shutdown('SIGINT'))
  process.on('SIGTERM', () => void shutdown('SIGTERM'))
}

main().catch((error) => {
  console.error('[api] failed to start:', error)
  process.exit(1)
})
