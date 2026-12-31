import ApiError from "./ApiError.js";

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

const isPlainObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

/**
 * Parses and validates a Clerk timestamp (Unix ms number, ISO string, or Date).
 * Returns a valid Date instance or throws ApiError(400).
 */
export const parseClerkTimestamp = (value, fieldName = "updatedAt") => {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw ApiError.badRequest(
        `Invalid ${fieldName} timestamp`,
        "INVALID_CLERK_TIMESTAMP"
      );
    }
    return new Date(value.getTime());
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0) {
      throw ApiError.badRequest(
        `Invalid ${fieldName} timestamp`,
        "INVALID_CLERK_TIMESTAMP"
      );
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw ApiError.badRequest(
        `Invalid ${fieldName} timestamp`,
        "INVALID_CLERK_TIMESTAMP"
      );
    }
    return parsed;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = new Date(value.trim());
    if (Number.isNaN(parsed.getTime())) {
      throw ApiError.badRequest(
        `Invalid ${fieldName} timestamp`,
        "INVALID_CLERK_TIMESTAMP"
      );
    }
    return parsed;
  }

  throw ApiError.badRequest(
    `Missing or invalid ${fieldName} timestamp`,
    "INVALID_CLERK_TIMESTAMP"
  );
};

const normalizeOptionalName = (value, fieldName) => {
  if (value === null) {
    return "";
  }
  if (typeof value !== "string") {
    throw ApiError.badRequest(
      `Invalid ${fieldName} value`,
      "INVALID_CLERK_IDENTITY"
    );
  }
  return value.trim();
};

const normalizeOptionalImageUrl = (value) => {
  if (value === null) {
    return "";
  }
  if (typeof value !== "string") {
    throw ApiError.badRequest(
      "Invalid imageUrl value",
      "INVALID_CLERK_IDENTITY"
    );
  }
  const trimmed = value.trim();
  if (trimmed === "") {
    return "";
  }
  if (!isValidHttpUrl(trimmed)) {
    throw ApiError.badRequest(
      "Profile imageUrl must be a valid http or https URL",
      "INVALID_CLERK_IDENTITY"
    );
  }
  return trimmed;
};

const resolvePrimaryEmail = (payload) => {
  const hasCamelPrimary = hasOwn(payload, "primaryEmailAddressId");
  const hasSnakePrimary = hasOwn(payload, "primary_email_address_id");
  const hasCamelList = hasOwn(payload, "emailAddresses");
  const hasSnakeList = hasOwn(payload, "email_addresses");

  if (!hasCamelPrimary && !hasSnakePrimary && !hasCamelList && !hasSnakeList) {
    return { present: false, value: undefined };
  }

  const primaryId = hasCamelPrimary
    ? payload.primaryEmailAddressId
    : hasSnakePrimary
      ? payload.primary_email_address_id
      : undefined;

  const emailList = hasCamelList
    ? payload.emailAddresses
    : hasSnakeList
      ? payload.email_addresses
      : undefined;

  // Explicitly cleared primary email
  if (primaryId === null || primaryId === "") {
    return { present: true, value: null };
  }

  // Missing primary email ID: do not blindly select emailAddresses[0]
  if (primaryId === undefined) {
    if (Array.isArray(emailList) && emailList.length === 0) {
      return { present: true, value: null };
    }
    return { present: false, value: undefined };
  }

  if (typeof primaryId !== "string") {
    throw ApiError.badRequest(
      "Invalid primary email address identifier",
      "INVALID_CLERK_IDENTITY"
    );
  }

  const normalizedPrimaryId = primaryId.trim();
  if (!normalizedPrimaryId) {
    return { present: true, value: null };
  }

  if (!Array.isArray(emailList)) {
    return { present: false, value: undefined };
  }

  const primaryEntry = emailList.find(
    (entry) => isPlainObject(entry) && entry.id === normalizedPrimaryId
  );

  if (!primaryEntry) {
    throw ApiError.badRequest(
      "Primary email address ID does not match any email entry",
      "INVALID_CLERK_IDENTITY"
    );
  }

  const rawEmail = hasOwn(primaryEntry, "emailAddress")
    ? primaryEntry.emailAddress
    : hasOwn(primaryEntry, "email_address")
      ? primaryEntry.email_address
      : undefined;

  if (rawEmail === null || rawEmail === "") {
    return { present: true, value: null };
  }

  if (typeof rawEmail !== "string") {
    throw ApiError.badRequest(
      "Invalid primary email address value",
      "INVALID_CLERK_IDENTITY"
    );
  }

  const normalizedEmail = rawEmail.trim().toLowerCase();
  return { present: true, value: normalizedEmail || null };
};

/**
 * Maps a trusted Clerk Backend SDK `User` object (camelCase) or Clerk webhook
 * `UserJSON` payload (snake_case) into FlowMind's internal identity shape.
 *
 * - Never reads role, status, preferences, or metadata fields.
 * - Distinguishes absent optional fields (omitted) from explicitly cleared
 *   values (`email: null`, `firstName: ""`, `lastName: ""`, `imageUrl: ""`).
 * - Express-independent: safe for reuse in middleware, services, and webhooks.
 */
export const mapClerkUser = (clerkPayload) => {
  if (!isPlainObject(clerkPayload)) {
    throw ApiError.badRequest(
      "Clerk user payload must be an object",
      "INVALID_CLERK_IDENTITY"
    );
  }

  if (typeof clerkPayload.id !== "string" || clerkPayload.id.trim() === "") {
    throw ApiError.badRequest(
      "Clerk user payload is missing a valid id",
      "INVALID_CLERK_IDENTITY"
    );
  }

  const rawUpdatedAt =
    clerkPayload.updatedAt !== undefined && clerkPayload.updatedAt !== null
      ? clerkPayload.updatedAt
      : clerkPayload.updated_at !== undefined && clerkPayload.updated_at !== null
        ? clerkPayload.updated_at
        : clerkPayload.createdAt !== undefined && clerkPayload.createdAt !== null
          ? clerkPayload.createdAt
          : clerkPayload.created_at;

  const clerkUpdatedAt = parseClerkTimestamp(rawUpdatedAt, "updatedAt");

  const mapped = {
    clerkId: clerkPayload.id.trim(),
    clerkUpdatedAt,
  };

  const emailResult = resolvePrimaryEmail(clerkPayload);
  if (emailResult.present) {
    mapped.email = emailResult.value;
  }

  if (hasOwn(clerkPayload, "firstName")) {
    mapped.firstName = normalizeOptionalName(clerkPayload.firstName, "firstName");
  } else if (hasOwn(clerkPayload, "first_name")) {
    mapped.firstName = normalizeOptionalName(clerkPayload.first_name, "first_name");
  }

  if (hasOwn(clerkPayload, "lastName")) {
    mapped.lastName = normalizeOptionalName(clerkPayload.lastName, "lastName");
  } else if (hasOwn(clerkPayload, "last_name")) {
    mapped.lastName = normalizeOptionalName(clerkPayload.last_name, "last_name");
  }

  if (hasOwn(clerkPayload, "imageUrl")) {
    mapped.imageUrl = normalizeOptionalImageUrl(clerkPayload.imageUrl);
  } else if (hasOwn(clerkPayload, "image_url")) {
    mapped.imageUrl = normalizeOptionalImageUrl(clerkPayload.image_url);
  }

  return mapped;
};

export default mapClerkUser;
