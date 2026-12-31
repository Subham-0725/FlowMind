import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import User from "../src/models/user.model.js";
import ApiError from "../src/utils/ApiError.js";
import { ensureUserIndexes } from "../src/services/user.service.js";
import {
  createEnsureAppUser,
  requireActiveUser,
} from "../src/middleware/user.middleware.js";
import { serializeUser } from "../src/utils/user.serializer.js";
import { getMyProfile } from "../src/controllers/user.controller.js";

const TEST_DB = "flowmind_phase3d2_test";
const MONGODB_URI = process.env.MONGODB_URI;

const makeClerkProfile = (overrides = {}) => ({
  id: "user_mw_1",
  emailAddresses: [{ id: "em_1", emailAddress: "mw@flowmind.dev" }],
  primaryEmailAddressId: "em_1",
  firstName: "Grace",
  lastName: "Hopper",
  imageUrl: "https://img.clerk.com/grace.png",
  updatedAt: 1700000100000,
  ...overrides,
});

const runMiddleware = (middleware, req) =>
  new Promise((resolve) => {
    const res = {
      statusCode: null,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        resolve({ error: null, res: this });
        return this;
      },
    };

    Promise.resolve(middleware(req, res, (err) => resolve({ error: err || null, res }))).catch(
      (err) => resolve({ error: err, res })
    );
  });

describe("user.middleware & serializer (isolated test DB)", { skip: !MONGODB_URI }, () => {
  before(async () => {
    assert.notEqual(TEST_DB, "flowmind");
    await mongoose.connect(MONGODB_URI, {
      dbName: TEST_DB,
      serverSelectionTimeoutMS: 10000,
    });
    const idx = await ensureUserIndexes();
    assert.equal(idx.verified, true);
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  after(async () => {
    if (mongoose.connection.readyState === 1) {
      assert.notEqual(mongoose.connection.name, "flowmind");
      assert.equal(mongoose.connection.name, TEST_DB);
      await mongoose.connection.dropDatabase();
      await mongoose.connection.close();
    }
  });

  it("rejects unauthenticated requests with HTTP 401", async () => {
    const mw = createEnsureAppUser({
      fetchClerkUser: async () => {
        throw new Error("should not be called");
      },
    });
    const { error } = await runMiddleware(mw, {});
    assert.ok(error instanceof ApiError);
    assert.equal(error.statusCode, 401);
    assert.equal(error.code, "UNAUTHORIZED");
  });

  it("provisions on first request and reuses stored user without calling Clerk API again", async () => {
    let fetchCalls = 0;
    const mw = createEnsureAppUser({
      fetchClerkUser: async (clerkId) => {
        fetchCalls += 1;
        return makeClerkProfile({ id: clerkId });
      },
    });

    // First request provisions user
    const req1 = { authUserId: "user_mw_first" };
    const r1 = await runMiddleware(mw, req1);
    assert.equal(r1.error, null);
    assert.equal(fetchCalls, 1);
    assert.ok(req1.appUser);
    assert.equal(req1.appUser.clerkId, "user_mw_first");
    assert.equal(req1.appUser.email, "mw@flowmind.dev");

    // Second request hits MongoDB fast-path, zero Clerk API calls
    const req2 = { authUserId: "user_mw_first" };
    const r2 = await runMiddleware(mw, req2);
    assert.equal(r2.error, null);
    assert.equal(fetchCalls, 1);
    assert.equal(req2.appUser._id.toString(), req1.appUser._id.toString());

    // Controller returns explicit allowlisted profile without internal fields
    const profileRes = await runMiddleware(getMyProfile, req2);
    assert.equal(profileRes.res.statusCode, 200);
    assert.equal(profileRes.res.body.success, true);
    const data = profileRes.res.body.data;
    assert.equal(data.id, req1.appUser._id.toString());
    assert.equal(data.clerkId, "user_mw_first");
    assert.equal("clerkUpdatedAt" in data, false);
    assert.equal("deletedAt" in data, false);
    assert.equal("__v" in data, false);
    assert.equal("_id" in data, false);
  });

  it("creates exactly one document under concurrent first-time requests", async () => {
    const mw = createEnsureAppUser({
      fetchClerkUser: async (clerkId) => makeClerkProfile({ id: clerkId }),
    });

    const results = await Promise.all(
      Array.from({ length: 5 }, () => {
        const req = { authUserId: "user_mw_race" };
        return runMiddleware(mw, req).then((out) => ({ ...out, req }));
      })
    );

    for (const r of results) {
      assert.equal(r.error, null);
      assert.ok(r.req.appUser);
    }

    const ids = new Set(results.map((r) => r.req.appUser._id.toString()));
    assert.equal(ids.size, 1);
    assert.equal(await User.countDocuments({ clerkId: "user_mw_race" }), 1);
  });

  it("rejects Clerk profile identity mismatch with HTTP 403 and creates no user", async () => {
    const mw = createEnsureAppUser({
      fetchClerkUser: async () => makeClerkProfile({ id: "user_DIFFERENT" }),
    });

    const { error } = await runMiddleware(mw, { authUserId: "user_mw_real" });
    assert.ok(error instanceof ApiError);
    assert.equal(error.statusCode, 403);
    assert.equal(error.code, "IDENTITY_MISMATCH");
    assert.equal(await User.countDocuments({}), 0);
  });

  it("returns HTTP 403 ACCOUNT_SUSPENDED for suspended users without reactivating", async () => {
    await User.create({
      clerkId: "user_mw_susp",
      email: "susp@flowmind.dev",
      status: "suspended",
    });

    const mw = createEnsureAppUser({
      fetchClerkUser: async () => {
        throw new Error("should not call Clerk for existing suspended user");
      },
    });
    const req = { authUserId: "user_mw_susp" };
    const r1 = await runMiddleware(mw, req);
    assert.equal(r1.error, null);

    const r2 = await runMiddleware(requireActiveUser, req);
    assert.ok(r2.error instanceof ApiError);
    assert.equal(r2.error.statusCode, 403);
    assert.equal(r2.error.code, "ACCOUNT_SUSPENDED");

    const stored = await User.findOne({ clerkId: "user_mw_susp" });
    assert.equal(stored.status, "suspended");
  });

  it("returns HTTP 403 ACCOUNT_DELETED for deleted users without reactivating", async () => {
    await User.create({
      clerkId: "user_mw_del",
      email: null,
      status: "deleted",
      deletedAt: new Date(1700000000000),
    });

    const mw = createEnsureAppUser({
      fetchClerkUser: async () => {
        throw new Error("should not call Clerk for existing deleted user");
      },
    });
    const req = { authUserId: "user_mw_del" };
    const r1 = await runMiddleware(mw, req);
    assert.equal(r1.error, null);

    const r2 = await runMiddleware(requireActiveUser, req);
    assert.ok(r2.error instanceof ApiError);
    assert.equal(r2.error.statusCode, 403);
    assert.equal(r2.error.code, "ACCOUNT_DELETED");

    const stored = await User.findOne({ clerkId: "user_mw_del" });
    assert.equal(stored.status, "deleted");
  });

  it("does not create incomplete users when Clerk profile retrieval fails", async () => {
    const mw503 = createEnsureAppUser({
      fetchClerkUser: async () => {
        const err = new Error("Clerk API 500 secret detail");
        err.status = 500;
        throw err;
      },
    });
    const r503 = await runMiddleware(mw503, { authUserId: "user_mw_fail500" });
    assert.ok(r503.error instanceof ApiError);
    assert.equal(r503.error.statusCode, 503);
    assert.equal(r503.error.code, "IDENTITY_PROVIDER_UNAVAILABLE");
    assert.equal(r503.error.message.includes("secret detail"), false);
    assert.equal(await User.countDocuments({}), 0);

    const mw404 = createEnsureAppUser({
      fetchClerkUser: async () => {
        const err = new Error("Not found");
        err.status = 404;
        throw err;
      },
    });
    const r404 = await runMiddleware(mw404, { authUserId: "user_mw_fail404" });
    assert.ok(r404.error instanceof ApiError);
    assert.equal(r404.error.statusCode, 401);
    assert.equal(r404.error.code, "IDENTITY_NOT_FOUND");
    assert.equal(await User.countDocuments({}), 0);
  });

  it("wraps unexpected MongoDB lookup failures as structured ApiError", async () => {
    const mw = createEnsureAppUser({
      findUser: async () => {
        throw ApiError.internal("Failed to retrieve user", "DATABASE_ERROR");
      },
      fetchClerkUser: async () => {
        throw new Error("should not be called");
      },
    });
    const { error } = await runMiddleware(mw, { authUserId: "user_mw_dbfail" });
    assert.ok(error instanceof ApiError);
    assert.equal(error.statusCode, 500);
    assert.equal(error.code, "DATABASE_ERROR");
  });

  it("serializeUser strictly allowlists public profile fields", () => {
    const doc = {
      _id: new mongoose.Types.ObjectId(),
      clerkId: "user_ser_1",
      email: "ser@flowmind.dev",
      firstName: "A",
      lastName: "B",
      imageUrl: "",
      role: "user",
      status: "active",
      preferences: { theme: "dark", emailNotifications: true },
      clerkUpdatedAt: new Date(),
      deletedAt: null,
      __v: 0,
      secretToken: "must-not-leak",
      createdAt: new Date(1700000000000),
      updatedAt: new Date(1700000001000),
    };

    const out = serializeUser(doc);
    assert.deepEqual(Object.keys(out).sort(), [
      "clerkId",
      "createdAt",
      "email",
      "firstName",
      "id",
      "imageUrl",
      "lastName",
      "preferences",
      "role",
      "status",
      "updatedAt",
    ]);
  });
});
