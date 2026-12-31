export class ApiError extends Error {
  constructor(statusCode, message, code = "API_ERROR", details = null) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ApiError);
    }
  }

  static badRequest(message = "Bad request", code = "BAD_REQUEST", details = null) {
    return new ApiError(400, message, code, details);
  }

  static unauthorized(
    message = "Authentication required",
    code = "UNAUTHORIZED"
  ) {
    return new ApiError(401, message, code);
  }

  static forbidden(message = "Forbidden", code = "FORBIDDEN") {
    return new ApiError(403, message, code);
  }

  static notFound(message = "Resource not found", code = "NOT_FOUND") {
    return new ApiError(404, message, code);
  }

  static payloadTooLarge(
    message = "Request payload exceeds allowed size",
    code = "PAYLOAD_TOO_LARGE"
  ) {
    return new ApiError(413, message, code);
  }

  static tooManyRequests(
    message = "Too many requests. Please try again later.",
    code = "RATE_LIMIT_EXCEEDED"
  ) {
    return new ApiError(429, message, code);
  }

  static internal(message = "Internal server error", code = "INTERNAL_ERROR") {
    return new ApiError(500, message, code);
  }

  static serviceUnavailable(
    message = "Service temporarily unavailable",
    code = "SERVICE_UNAVAILABLE"
  ) {
    return new ApiError(503, message, code);
  }
}

export default ApiError;
