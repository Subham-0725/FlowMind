import { z } from "zod";

/**
 * Strict Zod schema for partial user preference updates.
 * - Rejects unknown keys (including role, status, clerkId, and MongoDB operators).
 * - Disables implicit type coercion.
 * - Requires at least one supported preference field.
 */
export const updatePreferencesSchema = z
  .strictObject({
    theme: z.enum(["dark", "light", "system"]).optional(),
    emailNotifications: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.theme !== undefined || data.emailNotifications !== undefined,
    {
      message: "At least one preference field must be provided",
    }
  );

/**
 * Express middleware that validates `req.body` against `updatePreferencesSchema`
 * and forwards failures to the centralized ZodError handler (HTTP 400).
 */
export const validateUpdatePreferences = (req, res, next) => {
  const parsed = updatePreferencesSchema.safeParse(req.body);
  if (!parsed.success) {
    return next(parsed.error);
  }
  req.validatedPreferences = parsed.data;
  return next();
};

export default { updatePreferencesSchema, validateUpdatePreferences };
