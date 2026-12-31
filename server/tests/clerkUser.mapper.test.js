import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mapClerkUser, parseClerkTimestamp } from "../src/utils/clerkUser.mapper.js";

describe("clerkUser.mapper", () => {
  it("maps a Clerk Backend SDK User object (camelCase) and selects primary email", () => {
    const sdkUser = {
      id: "user_sdk_123",
      emailAddresses: [
        { id: "email_secondary", emailAddress: "secondary@example.com" },
        { id: "email_primary", emailAddress: "  Primary@FlowMind.DEV  " },
      ],
      primaryEmailAddressId: "email_primary",
      firstName: "  Subham ",
      lastName: " Satyajit  ",
      imageUrl: "https://img.clerk.com/avatar.png",
      updatedAt: 1700000005000,
      createdAt: 1700000000000,
      publicMetadata: { role: "admin", status: "suspended" },
      privateMetadata: { role: "admin" },
      unsafeMetadata: { theme: "light" },
      role: "admin",
      status: "deleted",
      preferences: { theme: "light", emailNotifications: false },
    };

    const mapped = mapClerkUser(sdkUser);

    assert.deepEqual(mapped, {
      clerkId: "user_sdk_123",
      email: "primary@flowmind.dev",
      firstName: "Subham",
      lastName: "Satyajit",
      imageUrl: "https://img.clerk.com/avatar.png",
      clerkUpdatedAt: new Date(1700000005000),
    });
    assert.equal("role" in mapped, false);
    assert.equal("status" in mapped, false);
    assert.equal("preferences" in mapped, false);
  });

  it("maps a Clerk webhook UserJSON payload (snake_case) and selects primary email", () => {
    const webhookUser = {
      id: "user_wh_456",
      email_addresses: [
        { id: "em_1", email_address: "first@example.com" },
        { id: "em_2", email_address: "PRIMARY@EXAMPLE.COM" },
      ],
      primary_email_address_id: "em_2",
      first_name: "Ada",
      last_name: "Lovelace",
      image_url: "http://cdn.example.com/ada.jpg",
      updated_at: 1700000010000,
      created_at: 1700000000000,
      public_metadata: { role: "admin" },
    };

    const mapped = mapClerkUser(webhookUser);

    assert.deepEqual(mapped, {
      clerkId: "user_wh_456",
      email: "primary@example.com",
      firstName: "Ada",
      lastName: "Lovelace",
      imageUrl: "http://cdn.example.com/ada.jpg",
      clerkUpdatedAt: new Date(1700000010000),
    });
  });

  it("supports users without email addresses and nullable profile fields", () => {
    const mapped = mapClerkUser({
      id: "user_no_email",
      emailAddresses: [],
      primaryEmailAddressId: null,
      firstName: null,
      lastName: null,
      imageUrl: "",
      updatedAt: 1700000020000,
    });

    assert.deepEqual(mapped, {
      clerkId: "user_no_email",
      email: null,
      firstName: "",
      lastName: "",
      imageUrl: "",
      clerkUpdatedAt: new Date(1700000020000),
    });
  });

  it("distinguishes absent optional fields from explicitly cleared values", () => {
    const partial = mapClerkUser({
      id: "user_partial",
      updatedAt: 1700000030000,
    });

    assert.deepEqual(partial, {
      clerkId: "user_partial",
      clerkUpdatedAt: new Date(1700000030000),
    });
    assert.equal("email" in partial, false);
    assert.equal("firstName" in partial, false);
    assert.equal("lastName" in partial, false);
    assert.equal("imageUrl" in partial, false);

    const cleared = mapClerkUser({
      id: "user_cleared",
      primaryEmailAddressId: null,
      emailAddresses: [],
      firstName: null,
      lastName: "",
      imageUrl: null,
      updatedAt: 1700000030000,
    });

    assert.equal(cleared.email, null);
    assert.equal(cleared.firstName, "");
    assert.equal(cleared.lastName, "");
    assert.equal(cleared.imageUrl, "");
  });

  it("falls back to createdAt/created_at only when updatedAt is null/undefined", () => {
    const mapped = mapClerkUser({
      id: "user_created_only",
      created_at: 1700000001000,
    });
    assert.equal(mapped.clerkUpdatedAt.getTime(), 1700000001000);
  });

  it("rejects non-object payloads, missing clerkId, and invalid timestamps", () => {
    assert.throws(() => mapClerkUser(null), { code: "INVALID_CLERK_IDENTITY" });
    assert.throws(() => mapClerkUser([]), { code: "INVALID_CLERK_IDENTITY" });
    assert.throws(() => mapClerkUser({ id: "   ", updatedAt: 1000 }), {
      code: "INVALID_CLERK_IDENTITY",
    });
    assert.throws(() => mapClerkUser({ id: "user_x" }), {
      code: "INVALID_CLERK_TIMESTAMP",
    });
    assert.throws(() => parseClerkTimestamp(-1), {
      code: "INVALID_CLERK_TIMESTAMP",
    });
    assert.throws(() => parseClerkTimestamp("not-a-date"), {
      code: "INVALID_CLERK_TIMESTAMP",
    });
  });

  it("rejects non-http(s) profile image URLs", () => {
    assert.throws(
      () =>
        mapClerkUser({
          id: "user_bad_img",
          imageUrl: "javascript:alert(1)",
          updatedAt: 1700000000000,
        }),
      { code: "INVALID_CLERK_IDENTITY" }
    );
    assert.throws(
      () =>
        mapClerkUser({
          id: "user_bad_img_2",
          image_url: "ftp://example.com/a.png",
          updated_at: 1700000000000,
        }),
      { code: "INVALID_CLERK_IDENTITY" }
    );
  });

  it("rejects mismatched primaryEmailAddressId instead of silently selecting email[0]", () => {
    assert.throws(
      () =>
        mapClerkUser({
          id: "user_bad_primary",
          primaryEmailAddressId: "email_missing",
          emailAddresses: [{ id: "email_other", emailAddress: "other@example.com" }],
          updatedAt: 1700000000000,
        }),
      { code: "INVALID_CLERK_IDENTITY" }
    );
  });
});
