import "dotenv/config";
import { z } from "zod";

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const envSchema = z.object({
  PORT: z.coerce
    .number()
    .int()
    .min(1, "PORT must be between 1 and 65535")
    .max(65535, "PORT must be between 1 and 65535")
    .default(5000),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  MONGODB_URI: z
    .string()
    .trim()
    .min(1, "MONGODB_URI is required")
    .refine(
      (value) =>
        value.startsWith("mongodb://") || value.startsWith("mongodb+srv://"),
      "MONGODB_URI must start with mongodb:// or mongodb+srv://"
    ),
  CLIENT_URL: z
    .string()
    .trim()
    .default("http://localhost:5173")
    .refine(isValidHttpUrl, "CLIENT_URL must be a valid http(s) URL")
    .transform((value) => value.replace(/\/+$/, "")),
  RATE_LIMIT_WINDOW_MS: z.coerce
    .number()
    .int()
    .min(1000)
    .default(15 * 60 * 1000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(1).default(100),
  CLERK_PUBLISHABLE_KEY: z
    .string()
    .trim()
    .min(1, "CLERK_PUBLISHABLE_KEY is required")
    .refine(
      (value) => value.startsWith("pk_test_") || value.startsWith("pk_live_"),
      "CLERK_PUBLISHABLE_KEY must start with pk_test_ or pk_live_"
    ),
  CLERK_SECRET_KEY: z
    .string()
    .trim()
    .min(1, "CLERK_SECRET_KEY is required")
    .refine(
      (value) => value.startsWith("sk_test_") || value.startsWith("sk_live_"),
      "CLERK_SECRET_KEY must start with sk_test_ or sk_live_"
    ),
  CLERK_WEBHOOK_SIGNING_SECRET: z
    .string()
    .trim()
    .optional()
    .refine(
      (value) =>
        value === undefined || value === "" || value.startsWith("whsec_"),
      "CLERK_WEBHOOK_SIGNING_SECRET must start with whsec_"
    )
    .transform((value) => (value ? value : undefined)),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("\n");

  console.error(`Environment validation failed:\n${details}`);
  process.exit(1);
}

const env = Object.freeze({
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === "production",
});

export default env;
