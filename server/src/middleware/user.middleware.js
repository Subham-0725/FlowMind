import { clerkClient } from "@clerk/express";
import ApiError from "../utils/ApiError.js";
import {
  findUserByClerkId,
  provisionClerkUser,
} from "../services/user.service.js";

const mapClerkFetchError = (error) => {
  if (error instanceof ApiError) {
    return error;
  }

  const status = error?.status ?? error?.statusCode;
  if (status === 404) {
    return ApiError.unauthorized(
      "Authenticated identity could not be verified",
      "IDENTITY_NOT_FOUND"
    );
  }
  if (status === 401 || status === 403) {
    return ApiError.serviceUnavailable(
      "Identity provider authentication failed",
      "IDENTITY_PROVIDER_UNAVAILABLE"
    );
  }
  if (status === 429 || (typeof status === "number" && status >= 500)) {
    return ApiError.serviceUnavailable(
      "Identity provider is temporarily unavailable",
      "IDENTITY_PROVIDER_UNAVAILABLE"
    );
  }

  return ApiError.serviceUnavailable(
    "Unable to retrieve user profile from identity provider",
    "IDENTITY_PROVIDER_UNAVAILABLE"
  );
};

/**
 * Factory for the authenticated user provisioning middleware.
 * Injecting dependencies keeps automated tests deterministic without monkey-patching.
 *
 * IMPORTANT:
 * Future workflow, credential, and execution routes MUST apply:
 *   requireAuthentication → ensureAppUser → requireActiveUser
 * Never rely on `requireAuthentication` alone for application resource access.
 */
export const createEnsureAppUser = ({
  findUser = findUserByClerkId,
  fetchClerkUser = (clerkId) => clerkClient.users.getUser(clerkId),
  provisionUser = provisionClerkUser,
} = {}) => {
  return async (req, res, next) => {
    const clerkId = req.authUserId;

    if (typeof clerkId !== "string" || clerkId.trim() === "") {
      return next(
        ApiError.unauthorized("Authentication required", "UNAUTHORIZED")
      );
    }

    const normalizedClerkId = clerkId.trim();

    try {
      // Fast path: reuse stored MongoDB document without calling Clerk API
      const existingUser = await findUser(normalizedClerkId);
      if (existingUser) {
        req.appUser = existingUser;
        return next();
      }

      // First-time user: fetch trusted profile from Clerk Backend SDK
      let clerkProfile;
      try {
        clerkProfile = await fetchClerkUser(normalizedClerkId);
      } catch (error) {
        return next(mapClerkFetchError(error));
      }

      // Verify retrieved Clerk profile matches the authenticated Clerk userId
      if (
        !clerkProfile ||
        typeof clerkProfile.id !== "string" ||
        clerkProfile.id.trim() !== normalizedClerkId
      ) {
        return next(
          ApiError.forbidden(
            "Authenticated identity mismatch",
            "IDENTITY_MISMATCH"
          )
        );
      }

      // Atomic insert-if-missing; safe under concurrent requests and never
      // reactivates suspended or deleted accounts.
      const { user } = await provisionUser(clerkProfile);
      req.appUser = user;
      return next();
    } catch (error) {
      if (error instanceof ApiError) {
        return next(error);
      }
      return next(
        ApiError.internal("Failed to resolve application user", "DATABASE_ERROR")
      );
    }
  };
};

/**
 * Default Express middleware that resolves a verified Clerk identity into a
 * persisted FlowMind MongoDB user and attaches it to `req.appUser`.
 */
export const ensureAppUser = createEnsureAppUser();

/**
 * Enforces FlowMind application-level account authorization.
 * Runs AFTER `ensureAppUser` so concurrent provisioning and tombstone checks
 * are always reflected in `req.appUser.status`.
 *
 * - active    → allowed
 * - suspended → 403 ACCOUNT_SUSPENDED
 * - deleted   → 403 ACCOUNT_DELETED
 */
export const requireActiveUser = (req, res, next) => {
  if (!req.appUser) {
    return next(
      ApiError.internal(
        "Application user context is missing",
        "USER_CONTEXT_MISSING"
      )
    );
  }

  if (req.appUser.status === "suspended") {
    return next(
      ApiError.forbidden("Your account is suspended", "ACCOUNT_SUSPENDED")
    );
  }

  if (req.appUser.status === "deleted") {
    return next(
      ApiError.forbidden("This account has been deleted", "ACCOUNT_DELETED")
    );
  }

  if (req.appUser.status !== "active") {
    return next(
      ApiError.forbidden("Account access is restricted", "ACCOUNT_RESTRICTED")
    );
  }

  return next();
};

export default { ensureAppUser, createEnsureAppUser, requireActiveUser };
