import { serializeUser } from "../utils/user.serializer.js";
import { updateUserPreferences } from "../services/user.service.js";
import { updatePreferencesSchema } from "../validators/user.validator.js";

export const getMyProfile = (req, res) => {
  res.status(200).json({
    success: true,
    data: serializeUser(req.appUser),
  });
};

export const updateMyPreferences = async (req, res, next) => {
  try {
    let preferences = req.validatedPreferences;

    if (!preferences) {
      const parsed = updatePreferencesSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(parsed.error);
      }
      preferences = parsed.data;
    }

    const updatedUser = await updateUserPreferences(
      req.authUserId,
      preferences
    );

    return res.status(200).json({
      success: true,
      data: {
        preferences: {
          theme: updatedUser.preferences?.theme ?? "dark",
          emailNotifications:
            updatedUser.preferences?.emailNotifications ?? true,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

export default { getMyProfile, updateMyPreferences };
