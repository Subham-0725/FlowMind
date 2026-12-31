import mongoose from "mongoose";

/**
 * User preferences managed exclusively by FlowMind.
 * `_id: false` avoids creating an unnecessary nested ObjectId.
 */
const preferencesSchema = new mongoose.Schema(
  {
    theme: {
      type: String,
      enum: ["dark", "light", "system"],
      default: "dark",
    },
    emailNotifications: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

/**
 * FlowMind User model (`users` collection).
 *
 * Field Ownership:
 * - Clerk-managed (identity): clerkId, email, firstName, lastName, imageUrl
 * - FlowMind-managed (application): role, status, preferences
 * - Server-controlled sync metadata: clerkUpdatedAt, deletedAt
 * - Mongoose-managed: createdAt, updatedAt
 *
 * Security invariants:
 * - Never store passwords, password hashes, session/refresh tokens, or secrets.
 * - Never accept client-provided role or status as trusted values.
 * - Do not embed workflows, execution history, or third-party credentials here.
 * - No Mongoose hooks or automatic writes on import.
 */
const userSchema = new mongoose.Schema(
  {
    // --- Clerk-managed identity fields ---
    clerkId: {
      type: String,
      required: [true, "clerkId is required"],
      unique: true, // Creates the unique index on { clerkId: 1 } without redundant `index: true`
      immutable: true,
      trim: true,
    },
    email: {
      type: String,
      default: null,
      trim: true,
      lowercase: true,
    },
    firstName: {
      type: String,
      trim: true,
      default: "",
    },
    lastName: {
      type: String,
      trim: true,
      default: "",
    },
    imageUrl: {
      type: String,
      trim: true,
      default: "",
    },

    // --- FlowMind-managed application fields ---
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    status: {
      type: String,
      enum: ["active", "suspended", "deleted"],
      default: "active",
    },

    // --- FlowMind-managed preferences ---
    preferences: {
      type: preferencesSchema,
      default: () => ({}),
    },

    // --- Server-controlled synchronization metadata ---
    clerkUpdatedAt: {
      type: Date,
      default: null,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: "users",
    timestamps: true,
  }
);

export const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
