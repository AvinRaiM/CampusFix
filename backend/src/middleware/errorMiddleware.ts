import type {
  ErrorRequestHandler,
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from 'express'
import { MulterError } from 'multer'
import { ZodError } from 'zod'
import { isProduction } from '../config/env'
import { ApiError } from '../lib/api-error'
import { mapPrismaError } from '../lib/prisma-errors'

/**
 * Central error handling.
 *
 * Every thrown `ApiError`, validation failure, Prisma error and unexpected
 * exception ends up here and is converted into the documented envelope:
 *
 *   { "error": { "code": "...", "message": "...", "details": ... } }
 */

function normaliseError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (error instanceof ZodError) {
    return ApiError.unprocessable(
      'The request contains invalid data',
      error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    )
  }

  if (error instanceof MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return ApiError.unprocessable('The uploaded image is too large')
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return ApiError.unprocessable(
        'Unexpected file field. Use the field name "photo" and upload one image.',
      )
    }
    return ApiError.unprocessable(`Upload failed: ${error.message}`)
  }

  // express.json() raises a SyntaxError with `type` set to entity.parse.failed.
  if (
    error instanceof SyntaxError &&
    'type' in error &&
    (error as { type?: string }).type === 'entity.parse.failed'
  ) {
    return ApiError.badRequest('Request body is not valid JSON')
  }

  const prismaError = mapPrismaError(error)
  if (prismaError) return prismaError

  return new ApiError(500, 'INTERNAL_SERVER_ERROR', 'Something went wrong')
}

export const notFoundHandler: RequestHandler = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  next(
    ApiError.notFound(`Route ${req.method} ${req.originalUrl} does not exist`),
  )
}

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  // If a response is already streaming, Express must close the connection.
  if (res.headersSent) {
    next(error)
    return
  }

  const apiError = normaliseError(error)

  // Log server faults only; expected 4xx responses are not noise.
  if (apiError.statusCode >= 500) {
    console.error('[api] unhandled error:', error)
  }

  const body: {
    error: { code: string; message: string; details?: unknown }
  } = {
    error: {
      code: apiError.code,
      message: apiError.message,
    },
  }

  if (apiError.details !== undefined) {
    body.error.details = apiError.details
  }

  // Include a stack trace in development to speed up debugging, but never in
  // production responses.
  if (!isProduction && apiError.statusCode >= 500) {
    ;(body.error as { stack?: string }).stack =
      error instanceof Error ? error.stack : undefined
  }

  res.status(apiError.statusCode).json(body)
}
