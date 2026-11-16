import type { NextFunction, Request, RequestHandler, Response } from 'express'
import { z } from 'zod'
import { ApiError } from '../lib/api-error'

type ValidationSource = 'body' | 'query' | 'params'

/**
 * Validates and replaces request data with the parsed result.
 *
 * Express 5 exposes `req.query` (and `req.params`) as read-only getters, so a
 * validated query is stored on `req.validatedQuery` and validated params on
 * `req.validatedParams`. Controllers read those properties.
 *
 * Failures produce a 422 response with a per-field list of messages, which is
 * the same shape used by the centralized error handler.
 */
export function validate(
  schema: z.ZodType,
  source: ValidationSource = 'body',
): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source])

    if (!result.success) {
      next(
        ApiError.unprocessable(
          'The request contains invalid data',
          result.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        ),
      )
      return
    }

    if (source === 'query') {
      req.validatedQuery = result.data
    } else if (source === 'params') {
      req.validatedParams = result.data
    } else {
      req.body = result.data
    }

    next()
  }
}

export function validateBody(schema: z.ZodType): RequestHandler {
  return validate(schema, 'body')
}

export function validateQuery(schema: z.ZodType): RequestHandler {
  return validate(schema, 'query')
}

export function validateParams(schema: z.ZodType): RequestHandler {
  return validate(schema, 'params')
}
