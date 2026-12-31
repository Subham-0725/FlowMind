import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";
import User from "../src/models/user.model.js";
import ApiError from "../src/utils/ApiError.js";
import { ensureUserIndexes } from "../src/services/user.service.js";
import errorHandler from "../src/middleware/errorHandler.js";
import { createVerifyClerkWebhook } from "../src/middleware/webhook.middleware.js";
import { requireActiveUser } from "../src/middleware/user.middleware.js";
import { createHandleClerkWebhook } from "../src/controllers/webhook.controller.js";
import { createWebhookRouter } from "../src/routes/webhook.routes.js";

const TEST_DB = "flowmind_phase3d4_test";
const MONGODB_URI = process.env.MONGODB_URI;

const TEST_SECRET_BYTES = crypto.randomBytes(24);
const TEST_SIGNING_SECRET = `whsec_${TEST_SECRET_BYTES.toString("base64")}`;

const signStandardWebhook = ({
  id = `msg_${crypto.randomUUID()}`,
  timestamp = Math.floor(Date.now() / 1000),
  body,
  secretBytes = TEST_SECRET_BYTES,
}) => {
  const signedContent = `${id}.${timestamp}.${body}`;
  const signature = crypto
    .createHmac("sha256", secretBytes)
    .update(signedContent)
    .digest("base64");

  return {
    "svix-id": id,
    "svix-timestamp": String(timestamp),
    "svix-signature": `v1,${signature}`,
  };
};

const makeWebhookUserData = (overrides = {}) => ({
  id: "user_wh_1",
  email_addresses: [{ id: "em_1", email_address: "alice@flowmind.dev" }],
  primary_email_address_id: "em_1",
  first_name: "Alice",
  last_name: "Smith",
  image_url: "https://img.clerk.com/alice.png",
  created_at: 1700000000000,
  updated_at: 1700000010000,
  ...overrides,
});

const createTestApp = ({ signingSecret, handler } = {}) => {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());

  const verifyMiddleware = createVerifyClerkWebhook({ signingSecret });
  app.use(
    "/api/v1/webhooks",
    createWebhookRouter({
      verifyMiddleware,
      handler: handler ?? createHandleClerkWebhook(),
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(errorHandler);
  return app;
};

const startServer = (app) =>
  new Promise((resolve) => {
    const server = app.listen(0, () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });

const closeServer = (server) =>
  new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });

const sendSignedEvent = async (baseUrl, event, opts = {}) => {
  const rawBody = JSON.stringify(event);
  const headers = signStandardWebhook({ body: rawBody, ...opts });
  const res = await fetch(`${baseUrl}/api/v1/webhooks/clerk`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: rawBody,
  });
  return { status: res.status, json: await res.json() };
};

describe("Clerk webhook signature security (real cryptography)", () => {
  let server;
  let baseUrl;
  let unconfiguredServer;
  let unconfiguredBaseUrl;
  let failingDbServer;
  let failingDbBaseUrl;

  before(async () => {
    const started1 = await startServer(
      createTestApp({
        signingSecret: TEST_SIGNING_SECRET,
        handler: createHandleClerkWebhook({
          processEvent: async () => ({
            handled: true,
            eventType: "user.created",
            outcome: "created",
          }),
        }),
      })
    );
    server = started1.server;
    baseUrl = started1.baseUrl;

    const started2 = await startServer(
      createTestApp({ signingSecret: undefined })
    );
    unconfiguredServer = started2.server;
    unconfiguredBaseUrl = started2.baseUrl;

    const started3 = await startServer(
      createTestApp({
        signingSecret: TEST_SIGNING_SECRET,
        handler: createHandleClerkWebhook({
          processEvent: async () => {
            throw ApiError.internal("Failed to synchronize user", "DATABASE_ERROR");
          },
        }),
      })
    );
    failingDbServer = started3.server;
    failingDbBaseUrl = started3.baseUrl;
  });

  after(async () => {
    await Promise.all([
      closeServer(server),
      closeServer(unconfiguredServer),
      closeServer(failingDbServer),
    ]);
  });

  it("fails closed with HTTP 503 when signing secret is missing", async () => {
    const res = await fetch(`${unconfiguredBaseUrl}/api/v1/webhooks/clerk`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "user.created", data: { id: "user_1" } }),
    });
    const json = await res.json();
    assert.equal(res.status, 503);
    assert.equal(json.success, false);
    assert.equal(json.code, "WEBHOOK_NOT_CONFIGURED");
  });

  it("rejects requests with missing signature headers", async () => {
    const res = await fetch(`${baseUrl}/api/v1/webhooks/clerk`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "user.created", data: { id: "user_1" } }),
    });
    const json = await res.json();
    assert.equal(res.status, 400);
    assert.equal(json.code, "INVALID_WEBHOOK_SIGNATURE");
  });

  it("rejects requests with invalid signature", async () => {
    const rawBody = JSON.stringify({ type: "user.created", data: { id: "user_1" } });
    const headers = signStandardWebhook({
      body: rawBody,
      secretBytes: crypto.randomBytes(24),
    });
    const res = await fetch(`${baseUrl}/api/v1/webhooks/clerk`, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: rawBody,
    });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).code, "INVALID_WEBHOOK_SIGNATURE");
  });

  it("rejects tampered request bodies", async () => {
    const originalBody = JSON.stringify({ type: "user.updated", data: { id: "user_1" } });
    const tamperedBody = JSON.stringify({ type: "user.updated", data: { id: "user_evil" } });
    const headers = signStandardWebhook({ body: originalBody });
    const res = await fetch(`${baseUrl}/api/v1/webhooks/clerk`, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: tamperedBody,
    });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).code, "INVALID_WEBHOOK_SIGNATURE");
  });

  it("rejects expired signature timestamps", async () => {
    const rawBody = JSON.stringify({ type: "user.created", data: { id: "user_old" } });
    const expiredTs = Math.floor(Date.now() / 1000) - 10 * 60;
    const headers = signStandardWebhook({ body: rawBody, timestamp: expiredTs });
    const res = await fetch(`${baseUrl}/api/v1/webhooks/clerk`, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: rawBody,
    });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).code, "INVALID_WEBHOOK_SIGNATURE");
  });

  it("rejects malformed JSON safely", async () => {
    const rawBody = "{not-valid-json";
    const headers = signStandardWebhook({ body: rawBody });
    const res = await fetch(`${baseUrl}/api/v1/webhooks/clerk`, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: rawBody,
    });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).code, "INVALID_WEBHOOK_SIGNATURE");
  });

  it("rejects unsupported Content-Type with HTTP 415", async () => {
    const res = await fetch(`${baseUrl}/api/v1/webhooks/clerk`, {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "hello",
    });
    assert.equal(res.status, 415);
    assert.equal((await res.json()).code, "UNSUPPORTED_MEDIA_TYPE");
  });

  it("rejects oversized webhook payloads (> 256kb) with HTTP 413", async () => {
    const bigBody = JSON.stringify({ pad: "x".repeat(300 * 1024) });
    const res = await fetch(`${baseUrl}/api/v1/webhooks/clerk`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: bigBody,
    });
    assert.equal(res.status, 413);
    assert.equal((await res.json()).code, "PAYLOAD_TOO_LARGE");
  });

  it("returns HTTP 500 when database persistence fails (never misleading 200)", async () => {
    const result = await sendSignedEvent(failingDbBaseUrl, {
      type: "user.created",
      timestamp: Date.now(),
      data: makeWebhookUserData(),
    });
    assert.equal(result.status, 500);
    assert.equal(result.json.success, false);
    assert.equal(result.json.code, "DATABASE_ERROR");
  });
});

describe(
  "Clerk webhook lifecycle handlers (isolated test DB)",
  { skip: !MONGODB_URI },
  () => {
    let server;
    let baseUrl;

    before(async () => {
      assert.notEqual(TEST_DB, "flowmind");
      await mongoose.connect(MONGODB_URI, {
        dbName: TEST_DB,
        serverSelectionTimeoutMS: 10000,
      });
      await ensureUserIndexes();

      const started = await startServer(
        createTestApp({ signingSecret: TEST_SIGNING_SECRET })
      );
      server = started.server;
      baseUrl = started.baseUrl;
    });

    beforeEach(async () => {
      await User.deleteMany({});
    });

    after(async () => {
      await closeServer(server);
      if (mongoose.connection.readyState === 1) {
        assert.notEqual(mongoose.connection.name, "flowmind");
        assert.equal(mongoose.connection.name, TEST_DB);
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
      }
    });

    it("handles user.created, duplicate delivery, and preserves existing app fields", async () => {
      const event = {
        type: "user.created",
        timestamp: 1700000010000,
        data: makeWebhookUserData({ id: "user_lc_create" }),
      };

      const r1 = await sendSignedEvent(baseUrl, event);
      assert.equal(r1.status, 200);
      assert.deepEqual(r1.json, { success: true, received: true });

      await User.updateOne(
        { clerkId: "user_lc_create" },
        { $set: { role: "admin", preferences: { theme: "light", emailNotifications: false } } }
      );

      // Duplicate delivery causes no duplicate doc and preserves app fields
      const r2 = await sendSignedEvent(baseUrl, event);
      assert.equal(r2.status, 200);
      assert.equal(await User.countDocuments({ clerkId: "user_lc_create" }), 1);

      const stored = await User.findOne({ clerkId: "user_lc_create" });
      assert.equal(stored.role, "admin");
      assert.equal(stored.preferences.theme, "light");
      assert.equal(stored.preferences.emailNotifications, false);
    });

    it("handles user.updated ordering, equal timestamps, provisioning, and suspended preservation", async () => {
      // Missing user provisioned via user.updated
      const r1 = await sendSignedEvent(baseUrl, {
        type: "user.updated",
        timestamp: 1700000010000,
        data: makeWebhookUserData({
          id: "user_lc_upd",
          first_name: "Initial",
          updated_at: 1700000010000,
        }),
      });
      assert.equal(r1.status, 200);

      await User.updateOne(
        { clerkId: "user_lc_upd" },
        { $set: { status: "suspended", role: "admin" } }
      );

      // Newer update replaces identity while preserving suspended status & role
      const r2 = await sendSignedEvent(baseUrl, {
        type: "user.updated",
        timestamp: 1700000050000,
        data: makeWebhookUserData({
          id: "user_lc_upd",
          first_name: "Newer",
          updated_at: 1700000050000,
        }),
      });
      assert.equal(r2.status, 200);

      // Stale update ignored safely
      const r3 = await sendSignedEvent(baseUrl, {
        type: "user.updated",
        timestamp: 1700000020000,
        data: makeWebhookUserData({
          id: "user_lc_upd",
          first_name: "Stale",
          updated_at: 1700000020000,
        }),
      });
      assert.equal(r3.status, 200);

      // Equal timestamp ignored deterministically
      const beforeEqual = await User.findOne({ clerkId: "user_lc_upd" });
      const r4 = await sendSignedEvent(baseUrl, {
        type: "user.updated",
        timestamp: 1700000050000,
        data: makeWebhookUserData({
          id: "user_lc_upd",
          first_name: "SameTs",
          updated_at: 1700000050000,
        }),
      });
      assert.equal(r4.status, 200);

      const stored = await User.findOne({ clerkId: "user_lc_upd" });
      assert.equal(stored.firstName, "Newer");
      assert.equal(stored.status, "suspended");
      assert.equal(stored.role, "admin");
      assert.equal(stored.updatedAt.getTime(), beforeEqual.updatedAt.getTime());
    });

    it("handles user.deleted idempotently, blocks reactivation, and rejects deleted user in authz", async () => {
      await sendSignedEvent(baseUrl, {
        type: "user.created",
        timestamp: 1700000010000,
        data: makeWebhookUserData({ id: "user_lc_del" }),
      });
      const created = await User.findOne({ clerkId: "user_lc_del" });

      const delTs = 1700000020000;
      const d1 = await sendSignedEvent(baseUrl, {
        type: "user.deleted",
        timestamp: delTs,
        data: { id: "user_lc_del", object: "user", deleted: true },
      });
      assert.equal(d1.status, 200);

      // Duplicate deletion keeps original deletedAt and _id
      const d2 = await sendSignedEvent(baseUrl, {
        type: "user.deleted",
        timestamp: delTs + 10000,
        data: { id: "user_lc_del", object: "user", deleted: true },
      });
      assert.equal(d2.status, 200);

      // Delayed create and update cannot reactivate deleted account
      await sendSignedEvent(baseUrl, {
        type: "user.created",
        timestamp: 1700000090000,
        data: makeWebhookUserData({ id: "user_lc_del", updated_at: 1700000090000 }),
      });
      await sendSignedEvent(baseUrl, {
        type: "user.updated",
        timestamp: 1700000099000,
        data: makeWebhookUserData({ id: "user_lc_del", first_name: "Ghost", updated_at: 1700000099000 }),
      });

      const stored = await User.findOne({ clerkId: "user_lc_del" });
      assert.equal(stored._id.toString(), created._id.toString());
      assert.equal(stored.status, "deleted");
      assert.equal(stored.deletedAt.getTime(), delTs);
      assert.equal(stored.firstName, "Alice");

      // Application authorization rejects deleted user with 403 ACCOUNT_DELETED
      let authzErr = null;
      requireActiveUser({ appUser: stored }, {}, (err) => {
        authzErr = err;
      });
      assert.equal(authzErr.statusCode, 403);
      assert.equal(authzErr.code, "ACCOUNT_DELETED");
    });

    it("handles deletion before creation via tombstone", async () => {
      const d = await sendSignedEvent(baseUrl, {
        type: "user.deleted",
        timestamp: 1700000020000,
        data: { id: "user_lc_tomb", object: "user", deleted: true },
      });
      assert.equal(d.status, 200);

      await sendSignedEvent(baseUrl, {
        type: "user.created",
        timestamp: 1700000050000,
        data: makeWebhookUserData({ id: "user_lc_tomb", updated_at: 1700000050000 }),
      });

      const stored = await User.findOne({ clerkId: "user_lc_tomb" });
      assert.equal(stored.status, "deleted");
      assert.equal(stored.email, null);
    });

    it("returns 200 with zero DB writes for unsupported event types", async () => {
      const r = await sendSignedEvent(baseUrl, {
        type: "session.created",
        timestamp: Date.now(),
        data: { id: "sess_123" },
      });
      assert.equal(r.status, 200);
      assert.deepEqual(r.json, { success: true, received: true });
      assert.equal(await User.countDocuments({}), 0);
    });

    it("rejects malformed verified event payloads with 400 and zero DB writes", async () => {
      const r = await sendSignedEvent(baseUrl, {
        type: "user.deleted",
        timestamp: Date.now(),
        data: { object: "user", deleted: true },
      });
      assert.equal(r.status, 400);
      assert.equal(r.json.code, "INVALID_WEBHOOK_PAYLOAD");
      assert.equal(await User.countDocuments({}), 0);
    });

    it("produces zero DB writes for invalid signature or tampered body", async () => {
      const rawBody = JSON.stringify({
        type: "user.created",
        timestamp: Date.now(),
        data: makeWebhookUserData({ id: "user_bad_sig" }),
      });
      const headers = signStandardWebhook({
        body: rawBody,
        secretBytes: crypto.randomBytes(24),
      });
      const res = await fetch(`${baseUrl}/api/v1/webhooks/clerk`, {
        method: "POST",
        headers: { "content-type": "application/json", ...headers },
        body: rawBody,
      });
      assert.equal(res.status, 400);
      assert.equal(await User.countDocuments({}), 0);
    });
  }
);
