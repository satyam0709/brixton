import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createApp } from "../../src/app.js";

async function withServer(application, run) {
  const server = await new Promise((resolve) => {
    const instance = application.listen(0, "127.0.0.1", () => resolve(instance));
  });

  try {
    const address = server.address();
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

describe("backend foundation", () => {
  it("returns ok status from GET /api/v1/health", async () => {
    await withServer(createApp(), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/v1/health`);
      assert.equal(response.status, 200);
      assert.match(response.headers.get("content-type") || "", /application\/json/i);

      const payload = await response.json();
      assert.equal(payload.data.status, "ok");
      assert.equal(payload.data.service, "brixton-power-backend");
      assert.equal(Number.isNaN(Date.parse(payload.data.timestamp)), false);
      assert.equal(
        new Date(payload.data.timestamp).toISOString(),
        payload.data.timestamp
      );
    });
  });

  it("returns 404 JSON for unknown routes", async () => {
    await withServer(createApp(), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/v1/unknown`);
      assert.equal(response.status, 404);

      const payload = await response.json();
      assert.equal(payload.error.code, "NOT_FOUND");
    });
  });

  it("rejects oversized JSON payloads with 413", async () => {
    const application = createApp({ jsonBodyLimit: "100b" });
    await withServer(application, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/v1/health`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ data: "x".repeat(250) }),
      });
      assert.equal(response.status, 413);

      const payload = await response.json();
      assert.equal(payload.error.code, "PAYLOAD_TOO_LARGE");
    });
  });

  it("rejects malformed JSON payloads with 400", async () => {
    await withServer(createApp(), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/v1/health`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not-valid-json",
      });
      assert.equal(response.status, 400);

      const payload = await response.json();
      assert.equal(payload.error.code, "INVALID_JSON");
    });
  });

  it("sets hardened security headers and omits x-powered-by on API responses", async () => {
    await withServer(createApp(), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/v1/health`);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("x-powered-by"), null);
      assert.equal(response.headers.get("x-content-type-options"), "nosniff");
      assert.equal(response.headers.get("x-frame-options"), "DENY");
      assert.equal(response.headers.get("referrer-policy"), "no-referrer");
      assert.equal(response.headers.get("cross-origin-resource-policy"), "same-site");
      assert.match(response.headers.get("permissions-policy") || "", /camera=\(\)/);
    });
  });
});
