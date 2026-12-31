/**
 * Standardized frontend API error preserving backend error codes and safe
 * validation details while stripping raw HTML or server stack traces.
 */
export class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
    this.isOperational = true

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ApiError)
    }
  }

  static isApiError(error) {
    return error instanceof ApiError
  }
}

const DEFAULT_STATUS_MESSAGES = {
  400: { code: 'BAD_REQUEST', message: 'Invalid request.' },
  401: { code: 'UNAUTHORIZED', message: 'Authentication required.' },
  403: { code: 'FORBIDDEN', message: 'You do not have permission to perform this action.' },
  404: { code: 'NOT_FOUND', message: 'Requested resource was not found.' },
  429: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests. Please try again later.' },
  500: { code: 'INTERNAL_ERROR', message: 'Something went wrong on the server.' },
  503: { code: 'SERVICE_UNAVAILABLE', message: 'Service is temporarily unavailable.' },
}

export function createApiErrorFromStatus(status, bodyPayload = null) {
  const fallback = DEFAULT_STATUS_MESSAGES[status] ?? {
    code: status >= 500 ? 'SERVER_ERROR' : 'HTTP_ERROR',
    message: status >= 500 ? 'Server error occurred.' : `Request failed (${status}).`,
  }

  const isStructured =
    bodyPayload !== null &&
    typeof bodyPayload === 'object' &&
    !Array.isArray(bodyPayload)

  const code =
    isStructured && typeof bodyPayload.code === 'string' && bodyPayload.code.trim()
      ? bodyPayload.code.trim()
      : fallback.code

  const message =
    isStructured &&
    typeof bodyPayload.message === 'string' &&
    bodyPayload.message.trim()
      ? bodyPayload.message.trim()
      : fallback.message

  const details =
    isStructured && Array.isArray(bodyPayload.details)
      ? bodyPayload.details
      : null

  return new ApiError(status, code, message, details)
}

export default ApiError
