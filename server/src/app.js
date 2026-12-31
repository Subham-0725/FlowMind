import express from "express";
import cors from "cors";
import helmet from "helmet";
import { clerkMiddleware } from "@clerk/express";
import env from "./config/env.js";
import ApiError from "./utils/ApiError.js";
import { apiRateLimiter } from "./middleware/rateLimiter.js";
import notFoundHandler from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";
import healthRoutes from "./routes/health.routes.js";
import webhookRoutes from "./routes/webhook.routes.js";
import v1Routes from "./routes/index.js";

const app = express();

// Explicitly disable Express signature header
app.disable("x-powered-by");

// Security headers
app.use(helmet());

// Clerk webhook endpoint mounted BEFORE cors(), express.json(), apiRateLimiter,
// and clerkMiddleware() so raw request bytes remain intact for signature
// verification and server-to-server deliveries bypass browser CORS/session auth.
app.use("/api/v1/webhooks", webhookRoutes);

// Strict CORS scoped to configured CLIENT_URL (not an auth mechanism)
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser requests with no Origin header (curl, health checks)
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/+$/, "");
      if (normalizedOrigin === env.CLIENT_URL) {
        return callback(null, true);
      }

      return callback(
        ApiError.forbidden(
          "Origin not allowed by CORS policy",
          "CORS_ORIGIN_DENIED"
        )
      );
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
    maxAge: 600,
  })
);

// Request body parsing with bounded size limit
app.use(express.json({ limit: "1mb" }));

// Health check kept public, un-limited, and independent of authentication
app.use("/api/health", healthRoutes);

// Clerk session verification + rate limiting scoped to /api/v1
// Note: clerkMiddleware attaches auth context without blocking public v1 routes;
// individual protected routes apply requireAuthentication.
app.use(
  "/api/v1",
  apiRateLimiter,
  clerkMiddleware({
    publishableKey: env.CLERK_PUBLISHABLE_KEY,
    secretKey: env.CLERK_SECRET_KEY,
    authorizedParties: [env.CLIENT_URL],
  }),
  v1Routes
);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
