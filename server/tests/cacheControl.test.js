import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import app from "../src/app.js";

describe("authenticated API Cache-Control: no-store", () => {
  let server;
  let baseUrl;

  before(
    () =>
      new Promise((resolve) => {
        server = app.listen(0, () => {
          baseUrl = `http://127.0.0.1:${server.address().port}`;
          resolve();
        });
      })
  );

  after(
    () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      })
  );

  it("sets Cache-Control: no-store on /api/v1/auth/me even on 401 responses", async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/me`);
    assert.equal(res.status, 401);
    assert.equal(res.headers.get("cache-control"), "no-store");
  });

  it("sets Cache-Control: no-store on /api/v1/users/me even on 401 responses", async () => {
    const res = await fetch(`${baseUrl}/api/v1/users/me`);
    assert.equal(res.status, 401);
    assert.equal(res.headers.get("cache-control"), "no-store");
  });

  it("sets Cache-Control: no-store on PATCH /api/v1/users/me/preferences even on 401 responses", async () => {
    const res = await fetch(`${baseUrl}/api/v1/users/me/preferences`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ theme: "light" }),
    });
    assert.equal(res.status, 401);
    assert.equal(res.headers.get("cache-control"), "no-store");
  });

  it("does not apply no-store to /api/health", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.notEqual(res.headers.get("cache-control"), "no-store");
  });
});
