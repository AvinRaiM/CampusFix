import { ApiError } from './api-error'

/**
 * Translates Prisma's known request errors into API errors.
 *
 * The check is intentionally structural (name + code) rather than relying on a
 * runtime `instanceof`, which keeps this module independent of the generated
 * client's internal error classes.
 */
type PrismaLikeError = {
  name?: string
  code?: string
  meta?: Record<string, unknown>
}

export function mapPrismaError(error: unknown): ApiError | null {
  if (typeof error !== 'object' || error === null) return null

  const candidate = error as PrismaLikeError

  if (candidate.name === 'PrismaClientValidationError') {
    return ApiError.badRequest('The request contains invalid data')
  }

  if (candidate.name !== 'PrismaClientKnownRequestError') return null

  switch (candidate.code) {
    case 'P2002': {
      const target = candidate.meta?.target
      const fields = Array.isArray(target) ? target.join(', ') : 'unique field'
      return ApiError.conflict(`A record with that ${fields} already exists`)
    }
    case 'P2003':
      return ApiError.conflict('This action would break a related record')
    case 'P2025':
      return ApiError.notFound('The requested record no longer exists')
    case 'P2034':
      return ApiError.conflict(
        'The request conflicted with another change. Please retry.',
      )
    default:
      return null
  }
}
