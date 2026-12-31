import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import User from "../src/models/user.model.js";
import {
  ensureUserIndexes,
  findUserByClerkId,
  syncClerkUser,
  provisionClerkUser,
  softDeleteClerkUser,
} from "../src/services/user.service.js";

const TEST_DB = "flowmind_phase3d1_test";
const MONGODB_URI = process.env.MONGODB_URI;

const makeSdkUser = (overrides = {}) => ({
  id: "user_test_1",
  emailAddresses: [
    { id: "em_1", emailAddress: "secondary@example.com" },
    { id: "em_2", emailAddress: "primary@flowmind.dev" },
  ],
  primaryEmailAddressId: "em_2",
  firstName: "Subham",
  lastName: "Satyajit",
  imageUrl: "https://img.clerk.com/u1.png",
  updatedAt: 1700000000000,
  ...overrides,
});

describe("user.service (isolated test DB)", { skip: !MONGODB_URI }, () => {
  before(async () => {
    await mongoose.connect(MONGODB_URI, {
      dbName: TEST_DB,
      serverSelectionTimeoutMS: 10000,
    });
    const indexCheck = await ensureUserIndexes();
    assert.equal(indexCheck.verified, true);
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  after(async () => {
    if (mongoose.connection.readyState === 1) {
      assert.equal(mongoose.connection.name, TEST_DB);
      await mongoose.connection.dropDatabase();
      await mongoose.connection.close();
    }
  });

  it("initializes and verifies the unique clerkId index", async () => {
    const result = await ensureUserIndexes();
    assert.equal(result.verified, true);
    const clerkIdx = result.indexes.find((i) => i.key?.clerkId === 1);
    assert.ok(clerkIdx);
    assert.equal(clerkIdx.unique, true);
  });

  it("provisions a new user with schema defaults", async () => {
    const res = await provisionClerkUser(
      makeSdkUser({
        id: "user_prov_1",
        publicMetadata: { role: "admin" },
      })
    );

    assert.equal(res.outcome, "created");
    assert.equal(res.user.clerkId, "user_prov_1");
    assert.equal(res.user.email, "primary@flowmind.dev");
    assert.equal(res.user.role, "user");
    assert.equal(res.user.status, "active");
    assert.equal(res.user.deletedAt, null);
    assert.equal(res.user.preferences.theme, "dark");
    assert.equal(res.user.preferences.emailNotifications, true);
    assert.ok(res.user.createdAt instanceof Date);
    assert.ok(res.user.clerkUpdatedAt instanceof Date);
  });

  it("handles repeated synchronization without duplicates and is deterministic on equal timestamps", async () => {
    const payload = makeSdkUser({ id: "user_idem_1", updatedAt: 1700000010000 });

    const first = await syncClerkUser(payload);
    assert.equal(first.outcome, "created");

    const second = await syncClerkUser(payload);
    assert.equal(second.outcome, "ignored_duplicate");
    assert.equal(
      second.user.updatedAt.getTime(),
      first.user.updatedAt.getTime()
    );

    const count = await User.countDocuments({ clerkId: "user_idem_1" });
    assert.equal(count, 1);
  });

  it("handles concurrent synchronization for the same clerkId without duplicate users", async () => {
    const payload = makeSdkUser({ id: "user_race_1", updatedAt: 1700000020000 });

    const results = await Promise.all([
      syncClerkUser(payload),
      syncClerkUser(payload),
      syncClerkUser(payload),
      syncClerkUser(payload),
      syncClerkUser(payload),
    ]);

    const createdCount = results.filter((r) => r.outcome === "created").length;
    assert.equal(createdCount, 1);

    const count = await User.countDocuments({ clerkId: "user_race_1" });
    assert.equal(count, 1);
  });

  it("updates identity fields while preserving role, status, preferences, and createdAt", async () => {
    const initial = await syncClerkUser(
      makeSdkUser({ id: "user_preserve_1", updatedAt: 1700000010000 })
    );

    await User.updateOne(
      { _id: initial.user._id },
      {
        $set: {
          role: "admin",
          status: "suspended",
          preferences: { theme: "light", emailNotifications: false },
        },
      }
    );

    const updated = await syncClerkUser(
      makeSdkUser({
        id: "user_preserve_1",
        firstName: "UpdatedName",
        emailAddresses: [{ id: "em_new", emailAddress: "new@flowmind.dev" }],
        primaryEmailAddressId: "em_new",
        updatedAt: 1700000050000,
      })
    );

    assert.equal(updated.outcome, "updated");
    assert.equal(updated.user.firstName, "UpdatedName");
    assert.equal(updated.user.email, "new@flowmind.dev");
    assert.equal(updated.user.role, "admin");
    assert.equal(updated.user.status, "suspended"); // remains suspended
    assert.equal(updated.user.preferences.theme, "light");
    assert.equal(updated.user.preferences.emailNotifications, false);
    assert.equal(
      updated.user.createdAt.getTime(),
      initial.user.createdAt.getTime()
    );
  });

  it("prevents older updates from overwriting newer data", async () => {
    await syncClerkUser(
      makeSdkUser({
        id: "user_order_1",
        firstName: "Newer",
        updatedAt: 1700000090000,
      })
    );

    const stale = await syncClerkUser(
      makeSdkUser({
        id: "user_order_1",
        firstName: "Older",
        updatedAt: 1700000050000,
      })
    );

    assert.equal(stale.outcome, "ignored_stale");
    assert.equal(stale.user.firstName, "Newer");

    const stored = await findUserByClerkId("user_order_1");
    assert.equal(stored.firstName, "Newer");
    assert.equal(stored.clerkUpdatedAt.getTime(), 1700000090000);
  });

  it("does not overwrite existing optional fields when omitted from a partial payload", async () => {
    await syncClerkUser(
      makeSdkUser({
        id: "user_partial_1",
        firstName: "KeepMe",
        updatedAt: 1700000010000,
      })
    );

    const res = await syncClerkUser({
      id: "user_partial_1",
      updatedAt: 1700000020000,
    });

    assert.equal(res.outcome, "updated");
    assert.equal(res.user.firstName, "KeepMe");
    assert.equal(res.user.email, "primary@flowmind.dev");
  });

  it("soft-deletes idempotently and prevents reactivation by delayed sync or provision", async () => {
    const created = await syncClerkUser(
      makeSdkUser({ id: "user_del_1", updatedAt: 1700000010000 })
    );

    const t1 = new Date(1700000020000);
    const t2 = new Date(1700000030000);

    const del1 = await softDeleteClerkUser({ clerkId: "user_del_1", deletedAt: t1 });
    assert.equal(del1.outcome, "deleted");
    assert.equal(del1.user.status, "deleted");
    assert.equal(del1.user._id.toString(), created.user._id.toString());
    assert.equal(del1.user.deletedAt.getTime(), t1.getTime());

    const del2 = await softDeleteClerkUser({ clerkId: "user_del_1", deletedAt: t2 });
    assert.equal(del2.outcome, "already_deleted");
    assert.equal(del2.user.deletedAt.getTime(), t1.getTime());

    const afterSync = await syncClerkUser(
      makeSdkUser({ id: "user_del_1", firstName: "Ghost", updatedAt: 1700000099000 })
    );
    assert.equal(afterSync.outcome, "ignored_deleted");
    assert.equal(afterSync.user.status, "deleted");
    assert.equal(afterSync.user.firstName, "Subham");

    const afterProv = await provisionClerkUser(
      makeSdkUser({ id: "user_del_1", updatedAt: 1700000099999 })
    );
    assert.equal(afterProv.outcome, "ignored_deleted");
    assert.equal(afterProv.user.status, "deleted");
  });

  it("creates a minimal tombstone when deletion arrives before creation", async () => {
    const tombstone = await softDeleteClerkUser({
      clerkId: "user_tomb_1",
      deletedAt: 1700000020000,
    });
    assert.equal(tombstone.outcome, "tombstoned");
    assert.equal(tombstone.user.status, "deleted");
    assert.equal(tombstone.user.email, null);

    const delayed = await syncClerkUser(
      makeSdkUser({ id: "user_tomb_1", updatedAt: 1700000050000 })
    );
    assert.equal(delayed.outcome, "ignored_deleted");
    assert.equal(delayed.user.status, "deleted");
  });

  it("throws a clean ApiError when database is not ready for index initialization", async () => {
    const conn = mongoose.connection;
    const savedDescriptor = Object.getOwnPropertyDescriptor(conn, "readyState");
    Object.defineProperty(conn, "readyState", {
      value: 0,
      configurable: true,
    });
    try {
      await assert.rejects(() => ensureUserIndexes(), {
        code: "DATABASE_NOT_READY",
      });
    } finally {
      if (savedDescriptor) {
        Object.defineProperty(conn, "readyState", savedDescriptor);
      } else {
        delete conn.readyState;
      }
    }
  });
});
