import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import User from "../src/models/user.model.js";
import ApiError from "../src/utils/ApiError.js";
import {
  ensureUserIndexes,
  syncClerkUser,
  updateUserPreferences,
} from "../src/services/user.service.js";
import {
  updatePreferencesSchema,
  validateUpdatePreferences,
} from "../src/validators/user.validator.js";
import {
  createEnsureAppUser,
  requireActiveUser,
} from "../src/middleware/user.middleware.js";
import {
  getMyProfile,
  updateMyPreferences,
} from "../src/controllers/user.controller.js";

const TEST_DB = "flowmind_phase3e_test";
const MONGODB_URI = process.env.MONGODB_URI;

const runChain = async (middlewares, req) => {
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };

  for (const mw of middlewares) {
    const err = await new Promise((resolve) => {
      let settled = false;
      const done = (e) => {
        if (!settled) {
          settled = true;
          resolve(e || null);
        }
      };

      const origJson = res.json.bind(res);
      res.json = (payload) => {
        origJson(payload);
        done(null);
        return res;
      };

      Promise.resolve(mw(req, res, done)).catch(done);
    });

    if (err) {
      return { error: err, res };
    }
    if (res.body !== null) {
      return { error: null, res };
    }
  }

  return { error: null, res };
};

describe("user.validator (updatePreferencesSchema)", () => {
  it("accepts all supported theme values and both boolean values", () => {
    for (const theme of ["dark", "light", "system"]) {
      const r = updatePreferencesSchema.safeParse({ theme });
      assert.equal(r.success, true);
      assert.deepEqual(r.data, { theme });
    }

    for (const emailNotifications of [true, false]) {
      const r = updatePreferencesSchema.safeParse({ emailNotifications });
      assert.equal(r.success, true);
      assert.deepEqual(r.data, { emailNotifications });
    }

    const both = updatePreferencesSchema.safeParse({
      theme: "light",
      emailNotifications: false,
    });
    assert.equal(both.success, true);
    assert.deepEqual(both.data, { theme: "light", emailNotifications: false });
  });

  it("rejects empty objects, invalid enums, wrong types, nulls, unknown keys, arrays, primitives, and MongoDB operators", () => {
    const invalidBodies = [
      {},
      { theme: "blue" },
      { emailNotifications: "false" },
      { emailNotifications: 1 },
      { theme: null },
      { emailNotifications: null },
      { theme: "dark", role: "admin" },
      { clerkId: "another_user" },
      { $set: { role: "admin" } },
      { theme: { nested: "dark" } },
      ["dark"],
      "dark",
      123,
      null,
    ];

    for (const body of invalidBodies) {
      const r = updatePreferencesSchema.safeParse(body);
      assert.equal(
        r.success,
        false,
        `Expected body to be rejected: ${JSON.stringify(body)}`
      );
    }
  });
});

describe(
  "user preferences service & endpoints (isolated test DB)",
  { skip: !MONGODB_URI },
  () => {
    before(async () => {
      assert.equal(TEST_DB, "flowmind_phase3e_test");
      await mongoose.connect(MONGODB_URI, {
        dbName: TEST_DB,
        serverSelectionTimeoutMS: 10000,
      });
      const idx = await ensureUserIndexes();
      assert.equal(idx.verified, true);
    });

    beforeEach(async () => {
      assert.equal(mongoose.connection.name, TEST_DB);
      await User.deleteMany({});
    });

    after(async () => {
      if (mongoose.connection.readyState === 1) {
        if (mongoose.connection.name !== TEST_DB) {
          throw new Error(
            `Aborting cleanup: connected DB "${mongoose.connection.name}" does not match "${TEST_DB}"`
          );
        }
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
      }
    });

    const createActiveUser = (clerkId = "user_pref_1", overrides = {}) =>
      User.create({
        clerkId,
        email: "pref@flowmind.dev",
        firstName: "Pref",
        lastName: "User",
        imageUrl: "https://img.clerk.com/pref.png",
        role: "user",
        status: "active",
        clerkUpdatedAt: new Date(1700000010000),
        preferences: { theme: "dark", emailNotifications: true },
        ...overrides,
      });

    it("updates both preferences and persists them for GET /users/me", async () => {
      const created = await createActiveUser("user_pref_both");
      const req = {
        authUserId: "user_pref_both",
        body: { theme: "light", emailNotifications: false },
      };

      const patch = await runChain(
        [
          createEnsureAppUser(),
          requireActiveUser,
          validateUpdatePreferences,
          updateMyPreferences,
        ],
        req
      );
      assert.equal(patch.error, null);
      assert.equal(patch.res.statusCode, 200);
      assert.deepEqual(patch.res.body, {
        success: true,
        data: {
          preferences: {
            theme: "light",
            emailNotifications: false,
          },
        },
      });

      const getReq = { authUserId: "user_pref_both" };
      const got = await runChain(
        [createEnsureAppUser(), requireActiveUser, getMyProfile],
        getReq
      );
      assert.equal(got.res.statusCode, 200);
      assert.deepEqual(got.res.body.data.preferences, {
        theme: "light",
        emailNotifications: false,
      });

      const stored = await User.findOne({ clerkId: "user_pref_both" });
      assert.equal(stored._id.toString(), created._id.toString());
      assert.equal(stored.email, "pref@flowmind.dev");
      assert.equal(stored.firstName, "Pref");
      assert.equal(stored.lastName, "User");
      assert.equal(stored.role, "user");
      assert.equal(stored.status, "active");
      assert.equal(stored.clerkUpdatedAt.getTime(), 1700000010000);
      assert.equal(stored.deletedAt, null);
      assert.equal(stored.createdAt.getTime(), created.createdAt.getTime());
      assert.ok(stored.updatedAt.getTime() >= created.updatedAt.getTime());
    });

    it("performs partial updates without overwriting omitted preference", async () => {
      await createActiveUser("user_pref_partial");

      const r1 = await updateUserPreferences("user_pref_partial", {
        theme: "system",
      });
      assert.equal(r1.preferences.theme, "system");
      assert.equal(r1.preferences.emailNotifications, true);

      const r2 = await updateUserPreferences("user_pref_partial", {
        emailNotifications: false,
      });
      assert.equal(r2.preferences.theme, "system");
      assert.equal(r2.preferences.emailNotifications, false);
    });

    it("handles concurrent updates to different preference fields without overwriting each other", async () => {
      await createActiveUser("user_pref_race");

      await Promise.all([
        updateUserPreferences("user_pref_race", { theme: "light" }),
        updateUserPreferences("user_pref_race", { emailNotifications: false }),
      ]);

      const stored = await User.findOne({ clerkId: "user_pref_race" });
      assert.equal(stored.preferences.theme, "light");
      assert.equal(stored.preferences.emailNotifications, false);
    });

    it("preserves updated preferences during subsequent Clerk identity sync", async () => {
      await createActiveUser("user_pref_sync");
      await updateUserPreferences("user_pref_sync", {
        theme: "light",
        emailNotifications: false,
      });

      const syncRes = await syncClerkUser({
        id: "user_pref_sync",
        email_addresses: [{ id: "em_1", email_address: "new@flowmind.dev" }],
        primary_email_address_id: "em_1",
        first_name: "Renamed",
        last_name: "User",
        image_url: "https://img.clerk.com/new.png",
        updated_at: 1700000050000,
      });

      assert.equal(syncRes.outcome, "updated");
      assert.equal(syncRes.user.firstName, "Renamed");
      assert.equal(syncRes.user.preferences.theme, "light");
      assert.equal(syncRes.user.preferences.emailNotifications, false);
    });

    it("rejects unauthenticated requests with 401", async () => {
      const r = await runChain(
        [
          createEnsureAppUser(),
          requireActiveUser,
          validateUpdatePreferences,
          updateMyPreferences,
        ],
        { body: { theme: "light" } }
      );
      assert.ok(r.error instanceof ApiError);
      assert.equal(r.error.statusCode, 401);
      assert.equal(r.error.code, "UNAUTHORIZED");
    });

    it("rejects suspended and deleted users with 403", async () => {
      await createActiveUser("user_pref_susp", { status: "suspended" });
      const rs = await runChain(
        [
          createEnsureAppUser(),
          requireActiveUser,
          validateUpdatePreferences,
          updateMyPreferences,
        ],
        { authUserId: "user_pref_susp", body: { theme: "light" } }
      );
      assert.equal(rs.error.statusCode, 403);
      assert.equal(rs.error.code, "ACCOUNT_SUSPENDED");

      await createActiveUser("user_pref_del", {
        status: "deleted",
        deletedAt: new Date(1700000020000),
      });
      const rd = await runChain(
        [
          createEnsureAppUser(),
          requireActiveUser,
          validateUpdatePreferences,
          updateMyPreferences,
        ],
        { authUserId: "user_pref_del", body: { theme: "light" } }
      );
      assert.equal(rd.error.statusCode, 403);
      assert.equal(rd.error.code, "ACCOUNT_DELETED");
    });

    it("prevents updating preferences if user becomes inactive between middleware authz and DB write", async () => {
      await createActiveUser("user_pref_mid_susp");

      // Simulate middleware having already authorized the active user
      await User.updateOne(
        { clerkId: "user_pref_mid_susp" },
        { $set: { status: "suspended" } }
      );

      await assert.rejects(
        () => updateUserPreferences("user_pref_mid_susp", { theme: "light" }),
        { statusCode: 403, code: "ACCOUNT_SUSPENDED" }
      );

      const stored = await User.findOne({ clerkId: "user_pref_mid_susp" });
      assert.equal(stored.preferences.theme, "dark");
    });

    it("isolates updates strictly to the authenticated user (prevents cross-account updates)", async () => {
      await createActiveUser("user_pref_a");
      await createActiveUser("user_pref_b");

      await updateUserPreferences("user_pref_a", { theme: "light" });

      const userA = await User.findOne({ clerkId: "user_pref_a" });
      const userB = await User.findOne({ clerkId: "user_pref_b" });
      assert.equal(userA.preferences.theme, "light");
      assert.equal(userB.preferences.theme, "dark");
    });
  }
);
