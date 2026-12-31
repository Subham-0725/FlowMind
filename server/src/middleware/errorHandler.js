import env from "../config/env.js";
import ApiError from "../utils/ApiError.js";

// Express 5 error-handling middleware (must keep all 4 arguments)
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = 500;
  let code = "INTERNAL_ERROR";
  let message = "Internal server error";
  let details = null;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (err?.name === "ZodError" && Array.isArray(err.issues)) {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = "Request validation failed";
    details = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
  } else if (
    err?.type === "entity.too.large" ||
    err?.status === 413 ||
    err?.statusCode === 413
  ) {
    statusCode = 413;
    code = "PAYLOAD_TOO_LARGE";
    message = "Request body exceeds the 1 MB limit";
  } else if (
    err instanceof SyntaxError &&
    (err.status === 400 || err.statusCode === 400) &&
    "body" in err
  ) {
    statusCode = 400;
    code = "INVALID_JSON";
    message = "Malformed JSON in request body";
  }

  if (statusCode >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err?.message || err);
  }

  const payload = {
    success: false,
    code,
    message:
      statusCode >= 500 && env.isProduction ? "Internal server error" : message,
  };

  if (details) {
    payload.details = details;
  }

  if (!env.isProduction && err?.stack && statusCode >= 500) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
};

export default errorHandler;
