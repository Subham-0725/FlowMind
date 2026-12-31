import mongoose from "mongoose";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import { mapClerkUser, parseClerkTimestamp } from "../utils/clerkUser.mapper.js";

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

const MAX_SYNC_RETRIES = 2;

const isDuplicateKeyError = (error) => error?.code === 11000;

const normalizeClerkId = (clerkId) => {
  if (typeof clerkId !== "string" || clerkId.trim() === "") {
    throw ApiError.badRequest(
      "A valid clerkId is required",
      "INVALID_CLERK_ID"
    );
  }
  return clerkId.trim();
};

const wrapDatabaseError = (error, fallbackMessage) => {
  if (error instanceof ApiError) {
    return error;
  }
  if (error?.name === "ValidationError" || error?.name === "CastError") {
    return ApiError.badRequest(
      "User data failed validation",
      "USER_VALIDATION_ERROR"
    );
  }
  return ApiError.internal(fallbackMessage, "DATABASE_ERROR");
};

const buildIdentityUpdate = (identity) => {
  const setFields = {
    clerkUpdatedAt: identity.clerkUpdatedAt,
  };

  const setOnInsertFields = {
    clerkId: identity.clerkId,
    role: "user",
    status: "active",
    deletedAt: null,
    preferences: {
      theme: "dark",
      emailNotifications: true,
    },
  };

  const optionalDefaults = {
    email: null,
    firstName: "",
    lastName: "",
    imageUrl: "",
  };

  for (const [field, defaultValue] of Object.entries(optionalDefaults)) {
    if (hasOwn(identity, field)) {
      setFields[field] = identity[field];
    } else {
      setOnInsertFields[field] = defaultValue;
    }
  }

  return {
    $set: setFields,
    $setOnInsert: setOnInsertFields,
  };
};

/**
 * Ensures the required unique `{ clerkId: 1 }` index exists on the `users`
 * collection without dropping or modifying existing data/indexes.
 * Must be called explicitly during controlled initialization (never on import).
 */
export const ensureUserIndexes = async () => {
  if (mongoose.connection.readyState !== 1) {
    throw ApiError.internal(
      "Database connection is not ready for index initialization",
      "DATABASE_NOT_READY"
    );
  }

  try {
    await User.createIndexes();
    const indexes = await User.collection.listIndexes().toArray();
    const clerkIdIndex = indexes.find(
      (idx) =>
        idx.unique === true &&
        idx.key?.clerkId === 1 &&
        Object.keys(idx.key).length === 1
    );

    if (!clerkIdIndex) {
      throw ApiError.internal(
        "Required unique index on clerkId is missing",
        "INDEX_VERIFICATION_FAILED"
      );
    }

    return {
      verified: true,
      indexes: indexes.map((idx) => ({
        name: idx.name,
        key: idx.key,
        unique: Boolean(idx.unique),
      })),
    };
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (isDuplicateKeyError(error)) {
      throw ApiError.internal(
        "Cannot create unique clerkId index because duplicate records exist. Resolve conflicts manually.",
        "INDEX_CONFLICT"
      );
    }
    throw ApiError.internal(
      "Failed to initialize user collection indexes",
      "INDEX_INITIALIZATION_FAILED"
    );
  }
};

/**
 * Finds a FlowMind user by their verified Clerk ID.
 */
export const findUserByClerkId = async (clerkId) => {
  const normalizedClerkId = normalizeClerkId(clerkId);
  try {
    return await User.findOne({ clerkId: normalizedClerkId });
  } catch (error) {
    throw wrapDatabaseError(error, "Failed to retrieve user");
  }
};

/**
 * Atomically updates individual preference fields for an active user using
 * dot-notation `$set` so omitted preferences and all other user fields remain
 * untouched.
 *
 * Includes `status: "active"` directly in the query filter to protect against
 * account status changes occurring between middleware authorization and write.
 */
export const updateUserPreferences = async (clerkId, preferences) => {
  const normalizedClerkId = normalizeClerkId(clerkId);

  if (
    preferences === null ||
    typeof preferences !== "object" ||
    Array.isArray(preferences)
  ) {
    throw ApiError.badRequest(
      "Preferences payload must be an object",
      "VALIDATION_ERROR"
    );
  }

  const setFields = {};
  if (hasOwn(preferences, "theme") && preferences.theme !== undefined) {
    setFields["preferences.theme"] = preferences.theme;
  }
  if (
    hasOwn(preferences, "emailNotifications") &&
    preferences.emailNotifications !== undefined
  ) {
    setFields["preferences.emailNotifications"] =
      preferences.emailNotifications;
  }

  if (Object.keys(setFields).length === 0) {
    throw ApiError.badRequest(
      "At least one preference field must be provided",
      "VALIDATION_ERROR"
    );
  }

  try {
    const updatedUser = await User.findOneAndUpdate(
      { clerkId: normalizedClerkId, status: "active" },
      { $set: setFields },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (updatedUser) {
      return updatedUser;
    }

    // No active document matched: distinguish restricted vs missing user
    const existing = await User.findOne({ clerkId: normalizedClerkId }).select(
      "status"
    );
    if (!existing) {
      throw ApiError.notFound("User not found", "USER_NOT_FOUND");
    }
    if (existing.status === "suspended") {
      throw ApiError.forbidden("Your account is suspended", "ACCOUNT_SUSPENDED");
    }
    if (existing.status === "deleted") {
      throw ApiError.forbidden("This account has been deleted", "ACCOUNT_DELETED");
    }
    throw ApiError.forbidden("Account access is restricted", "ACCOUNT_RESTRICTED");
  } catch (error) {
    throw wrapDatabaseError(error, "Failed to update user preferences");
  }
};

/**
 * Atomically synchronizes trusted Clerk identity data into MongoDB.
 *
 * Ordering & Concurrency Guarantees:
 * - Uses atomic conditional `findOneAndUpdate(..., { upsert: true })` backed
 *   by the unique `{ clerkId: 1 }` index.
 * - Preserves FlowMind-managed fields (`role`, `status`, `preferences`, `createdAt`).
 * - Never reactivates `deleted` or `suspended` accounts.
 * - Strict `<` timestamp ordering: equal timestamps are treated deterministically
 *   as already applied (`ignored_duplicate`) with zero unnecessary writes.
 *
 * Limitation:
 * - Timestamp-based ordering relies on Clerk's millisecond `updated_at` value;
 *   two distinct Clerk updates within the exact same millisecond cannot be
 *   ordered without a monotonic version/sequence number from Clerk.
 *
 * @returns {Promise<{ user: object, outcome: string }>}
 *   outcome: "created" | "updated" | "ignored_duplicate" | "ignored_stale" | "ignored_deleted"
 */
export const syncClerkUser = async (clerkPayload) => {
  const identity = mapClerkUser(clerkPayload);
  const filter = {
    clerkId: identity.clerkId,
    status: { $ne: "deleted" },
    $or: [
      { clerkUpdatedAt: null },
      { clerkUpdatedAt: { $exists: false } },
      { clerkUpdatedAt: { $lt: identity.clerkUpdatedAt } },
    ],
  };
  const update = buildIdentityUpdate(identity);

  for (let attempt = 0; attempt <= MAX_SYNC_RETRIES; attempt += 1) {
    try {
      const result = await User.findOneAndUpdate(filter, update, {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        setDefaultsOnInsert: true,
        includeResultMetadata: true,
      });

      const wasCreated = !result?.lastErrorObject?.updatedExisting;
      return {
        user: result.value,
        outcome: wasCreated ? "created" : "updated",
      };
    } catch (error) {
      if (!isDuplicateKeyError(error)) {
        throw wrapDatabaseError(error, "Failed to synchronize user");
      }

      // Duplicate key means another document with this clerkId already exists:
      // either it was deleted, has an equal/newer clerkUpdatedAt, or was just
      // inserted concurrently with an older timestamp.
      const existing = await User.findOne({ clerkId: identity.clerkId });
      if (!existing) {
        if (attempt < MAX_SYNC_RETRIES) {
          continue;
        }
        throw ApiError.internal(
          "User synchronization encountered a persistent concurrency conflict",
          "USER_SYNC_CONFLICT"
        );
      }

      if (existing.status === "deleted") {
        return { user: existing, outcome: "ignored_deleted" };
      }

      if (existing.clerkUpdatedAt instanceof Date) {
        const existingMs = existing.clerkUpdatedAt.getTime();
        const incomingMs = identity.clerkUpdatedAt.getTime();

        if (existingMs === incomingMs) {
          return { user: existing, outcome: "ignored_duplicate" };
        }
        if (existingMs > incomingMs) {
          return { user: existing, outcome: "ignored_stale" };
        }
      }

      if (attempt < MAX_SYNC_RETRIES) {
        continue;
      }

      throw ApiError.internal(
        "User synchronization encountered a persistent concurrency conflict",
        "USER_SYNC_CONFLICT"
      );
    }
  }

  throw ApiError.internal(
    "User synchronization failed unexpectedly",
    "USER_SYNC_CONFLICT"
  );
};

/**
 * Atomically provisions a missing user using trusted Clerk identity data.
 * If a user with the same `clerkId` already exists (active, suspended, or
 * deleted), returns the existing document without modifying it.
 *
 * @returns {Promise<{ user: object, outcome: "created" | "existing" | "ignored_deleted" }>}
 */
export const provisionClerkUser = async (clerkPayload) => {
  const identity = mapClerkUser(clerkPayload);
  const update = {
    $setOnInsert: {
      clerkId: identity.clerkId,
      email: hasOwn(identity, "email") ? identity.email : null,
      firstName: hasOwn(identity, "firstName") ? identity.firstName : "",
      lastName: hasOwn(identity, "lastName") ? identity.lastName : "",
      imageUrl: hasOwn(identity, "imageUrl") ? identity.imageUrl : "",
      role: "user",
      status: "active",
      deletedAt: null,
      preferences: {
        theme: "dark",
        emailNotifications: true,
      },
      clerkUpdatedAt: identity.clerkUpdatedAt,
    },
  };

  try {
    const result = await User.findOneAndUpdate(
      { clerkId: identity.clerkId },
      update,
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        setDefaultsOnInsert: true,
        includeResultMetadata: true,
      }
    );

    const wasCreated = !result?.lastErrorObject?.updatedExisting;
    if (wasCreated) {
      return { user: result.value, outcome: "created" };
    }
    return {
      user: result.value,
      outcome: result.value.status === "deleted" ? "ignored_deleted" : "existing",
    };
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      const existing = await User.findOne({ clerkId: identity.clerkId });
      if (existing) {
        return {
          user: existing,
          outcome: existing.status === "deleted" ? "ignored_deleted" : "existing",
        };
      }
    }
    throw wrapDatabaseError(error, "Failed to provision user");
  }
};

/**
 * Idempotently soft-deletes a user by Clerk ID.
 * If the user does not exist yet (deletion event arrives before creation),
 * inserts a minimal tombstone document with `status: "deleted"` so delayed
 * create/update events cannot reactivate the account.
 *
 * @returns {Promise<{ user: object, outcome: "deleted" | "tombstoned" | "already_deleted" }>}
 */
export const softDeleteClerkUser = async ({
  clerkId,
  deletedAt = new Date(),
} = {}) => {
  const normalizedClerkId = normalizeClerkId(clerkId);
  const normalizedDeletedAt = parseClerkTimestamp(deletedAt, "deletedAt");

  const filter = {
    clerkId: normalizedClerkId,
    status: { $ne: "deleted" },
  };

  const update = {
    $set: {
      status: "deleted",
      deletedAt: normalizedDeletedAt,
    },
    $setOnInsert: {
      clerkId: normalizedClerkId,
      email: null,
      firstName: "",
      lastName: "",
      imageUrl: "",
      role: "user",
      preferences: {
        theme: "dark",
        emailNotifications: true,
      },
      clerkUpdatedAt: null,
    },
  };

  try {
    const result = await User.findOneAndUpdate(filter, update, {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
      setDefaultsOnInsert: true,
      includeResultMetadata: true,
    });

    const wasCreated = !result?.lastErrorObject?.updatedExisting;
    return {
      user: result.value,
      outcome: wasCreated ? "tombstoned" : "deleted",
    };
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      throw wrapDatabaseError(error, "Failed to soft-delete user");
    }

    const existing = await User.findOne({ clerkId: normalizedClerkId });
    if (existing && existing.status === "deleted") {
      return { user: existing, outcome: "already_deleted" };
    }

    throw ApiError.internal(
      "Soft-deletion encountered a concurrency conflict",
      "USER_DELETE_CONFLICT"
    );
  }
};
