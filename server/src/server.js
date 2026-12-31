import env from "./config/env.js";
import app from "./app.js";
import connectDB, { disconnectDB } from "./config/db.js";
import { ensureUserIndexes } from "./services/user.service.js";

const SHUTDOWN_TIMEOUT_MS = 10000;

let server = null;
let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  console.log(`\nReceived ${signal}. Starting graceful shutdown...`);

  const forceTimer = setTimeout(() => {
    console.error("Graceful shutdown timed out. Forcing exit.");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceTimer.unref();

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      console.log("HTTP server closed.");
    }

    await disconnectDB();
    clearTimeout(forceTimer);
    process.exit(0);
  } catch (error) {
    console.error("Error during graceful shutdown:", error.message);
    clearTimeout(forceTimer);
    process.exit(1);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

const startServer = async () => {
  try {
    await connectDB();
    await ensureUserIndexes();

    server = app.listen(env.PORT, () => {
      console.log(
        `FlowMind server running on port ${env.PORT} (${env.NODE_ENV})`
      );
    });

    server.on("error", async (error) => {
      console.error("HTTP server error:", error.message);
      await disconnectDB().catch(() => {});
      process.exit(1);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    await disconnectDB().catch(() => {});
    process.exit(1);
  }
};

startServer();
