/**
 * Explicit allowlist serializer for FlowMind user API responses.
 * Excludes internal sync metadata (`clerkUpdatedAt`), `deletedAt`, `__v`,
 * tokens, and secrets.
 */
export const serializeUser = (user) => ({
  id: user._id.toString(),
  clerkId: user.clerkId,
  email: user.email ?? null,
  firstName: user.firstName ?? "",
  lastName: user.lastName ?? "",
  imageUrl: user.imageUrl ?? "",
  role: user.role,
  status: user.status,
  preferences: {
    theme: user.preferences?.theme ?? "dark",
    emailNotifications: user.preferences?.emailNotifications ?? true,
  },
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export default serializeUser;
