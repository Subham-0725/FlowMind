import { getAuth } from "@clerk/express";
import ApiError from "../utils/ApiError.js";

/**
 * Reusable Express guard for protected API routes.
 * Relies exclusively on Clerk's verified request auth context.
 */
export const requireAuthentication = (req, res, next) => {
  const auth = getAuth(req);

  if (!auth?.isAuthenticated || !auth?.userId) {
    return next(ApiError.unauthorized("Authentication required", "UNAUTHORIZED"));
  }

  // Attach only the verified userId — never trust client-supplied identifiers
  req.authUserId = auth.userId;
  return next();
};

export default requireAuthentication;
