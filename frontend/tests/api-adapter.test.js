import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ContentApiError,
  getAllowedArticleSlugs,
  getCategories,
  getPage,
  getPostBySlug,
  getPosts,
  getProductByPath,
  getProducts,
  getSettings,
  resolveApiConfig,
} from "../src/lib/content/api-adapter.js";
import * as contentIndex from "../src/lib/content/index.js";
import {
  buildSubmissionIntentSignature,
  resolveSubmissionIntent,
  submitEnquiryRequest,
} from "../src/lib/api/enquiries-client.js";

function jsonResponse(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });
}

describe("Phase 14 API content adapter and selector", () => {
  it("resolves API config, strips trailing slashes, and clamps timeout bounds", () => {
    const config = resolveApiConfig({
      apiBaseUrl: "http://localhost:5000/api/v1///",
      timeoutMs: 99999,
    });
    assert.equal(config.baseUrl, "http://localhost:5000/api/v1");
    assert.equal(config.timeoutMs, 30000);

    const low = resolveApiConfig({
      apiBaseUrl: "https://api.example.com/api/v1",
      timeoutMs: 25,
    });
    assert.equal(low.timeoutMs, 100);

    assert.throws(
      () => resolveApiConfig({ apiBaseUrl: "ftp://example.com/api/v1" }),
      (error) => error instanceof ContentApiError && error.code === "INVALID_API_CONFIG"
    );
    assert.throws(
      () => resolveApiConfig({ apiBaseUrl: "http://localhost:5000/api/v1", timeoutMs: "abc" }),
      (error) => error instanceof ContentApiError && error.code === "INVALID_API_CONFIG"
    );
  });

  it("calls expected endpoints with no-store caching and returns payloads unchanged", async () => {
    const calls = [];
    const fetchImpl = async (url, init) => {
      calls.push({ url, init });
      if (url.endsWith("/settings")) {
        return jsonResponse({ data: { brandName: "Brixton Power Pvt Ltd" } });
      }
      if (url.endsWith("/pages/home")) {
        return jsonResponse({ data: { key: "home", heroSlides: [] } });
      }
      if (url.endsWith("/categories")) {
        return jsonResponse({ data: [{ slug: "fasteners-nuts" }], meta: { total: 1 } });
      }
      if (url.includes("/products?")) {
        return jsonResponse({
          data: [{ id: "grid-001", slug: "square-nuts" }],
          meta: { total: 1, page: 1, limit: 50, category: "fasteners-nuts" },
        });
      }
      if (url.endsWith("/products/service/square-nuts")) {
        return jsonResponse({ data: { id: "grid-001", name: "Square Nuts" } });
      }
      if (url.includes("/posts?")) {
        return jsonResponse({ data: [], meta: { total: 0, page: 1, limit: 9 } });
      }
      if (url.endsWith("/posts/the-legacy-of-excellence-in-brass-and-metal-manufacturing")) {
        return jsonResponse({ data: { id: "post-04", slug: "the-legacy-of-excellence-in-brass-and-metal-manufacturing" } });
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "missing" } }, 404);
    };

    const opts = { apiBaseUrl: "http://localhost:5000/api/v1", fetchImpl };
    assert.equal((await getSettings(opts)).data.brandName, "Brixton Power Pvt Ltd");
    assert.equal((await getPage("home", opts)).data.key, "home");
    assert.equal((await getCategories(opts)).meta.total, 1);
    assert.equal((await getProducts({ category: "fasteners-nuts" }, opts)).data[0].id, "grid-001");
    assert.equal((await getProductByPath("service", "square-nuts", opts)).data.name, "Square Nuts");
    assert.equal((await getPosts({}, opts)).meta.total, 0);
    assert.equal(
      (await getPostBySlug("the-legacy-of-excellence-in-brass-and-metal-manufacturing", opts)).data.id,
      "post-04"
    );

    assert.ok(calls.every((entry) => entry.init.cache === "no-store"));
    assert.ok(calls.every((entry) => entry.init.headers.Accept === "application/json"));
  });

  it("returns null on 404 lookups and enforces prefix and article allowlists", async () => {
    const fetchImpl = async () =>
      jsonResponse({ error: { code: "NOT_FOUND", message: "Not found" } }, 404);
    const opts = { apiBaseUrl: "http://localhost:5000/api/v1", fetchImpl };

    assert.equal(await getSettings(opts), null);
    assert.equal(await getPage("missing", opts), null);
    assert.equal(await getProductByPath("service", "missing", opts), null);
    assert.equal(await getPostBySlug("aboutus", opts), null);
    assert.equal(getAllowedArticleSlugs().length, 4);
    assert.equal(contentIndex.getAllowedArticleSlugs().length, 4);

    await assert.rejects(
      () => getProductByPath("admin", "square-nuts", opts),
      (error) => error instanceof ContentApiError && error.code === "INVALID_PRODUCT_PREFIX"
    );
  });

  it("surfaces API outage, timeout, and malformed payload errors without fixture fallback", async () => {
    await assert.rejects(
      () =>
        contentIndex.getProducts(
          {},
          {
            contentSource: "api",
            apiBaseUrl: "http://127.0.0.1:5999",
            fetchImpl: async () => {
              throw new TypeError("fetch failed");
            },
          }
        ),
      (error) =>
        error instanceof ContentApiError &&
        error.code === "API_UNAVAILABLE" &&
        error.statusCode === 503
    );

    await assert.rejects(
      () =>
        getCategories({
          apiBaseUrl: "http://localhost:5000/api/v1",
          timeoutMs: 100,
          fetchImpl: async (_url, init) =>
            new Promise((_resolve, reject) => {
              init.signal.addEventListener("abort", () => {
                const abortError = new Error("aborted");
                abortError.name = "AbortError";
                reject(abortError);
              });
            }),
        }),
      (error) =>
        error instanceof ContentApiError &&
        error.code === "API_TIMEOUT" &&
        error.statusCode === 504
    );

    await assert.rejects(
      () =>
        getCategories({
          apiBaseUrl: "http://localhost:5000/api/v1",
          fetchImpl: async () => jsonResponse({ ok: true }),
        }),
      (error) => error instanceof ContentApiError && error.code === "API_INVALID_RESPONSE"
    );

    await assert.rejects(
      () => contentIndex.getProducts({}, { contentSource: "fixture", nodeEnv: "production" }),
      /CONTENT_SOURCE=fixture is forbidden in production/
    );
  });
});

describe("Phase 14 browser enquiry client", () => {
  it("reuses Idempotency-Key for identical trimmed intent and rotates on payload change", () => {
    const firstPayload = {
      source: "product",
      productId: "grid-001",
      email: " Buyer@Example.com ",
      message: "Need 500 pieces\r\nMetric thread.",
    };
    const sameIntentPayload = {
      source: "product",
      productId: "grid-001",
      email: "buyer@example.com",
      message: "Need 500 pieces\nMetric thread.",
    };
    const changedPayload = {
      ...sameIntentPayload,
      message: "Need 1000 pieces",
    };

    assert.equal(
      buildSubmissionIntentSignature(firstPayload),
      buildSubmissionIntentSignature(sameIntentPayload)
    );

    const firstIntent = resolveSubmissionIntent(null, firstPayload);
    assert.match(firstIntent.key, /^[A-Za-z0-9._:-]{8,128}$/);

    const reusedIntent = resolveSubmissionIntent(firstIntent, sameIntentPayload);
    assert.equal(reusedIntent.key, firstIntent.key);

    const rotatedIntent = resolveSubmissionIntent(reusedIntent, changedPayload);
    assert.notEqual(rotatedIntent.key, firstIntent.key);
  });

  it("posts to trailing-slash proxy endpoint and maps 201, 422, 429, 409, non-JSON 502, and timeouts", async () => {
    let seenCall = null;
    const created = await submitEnquiryRequest(
      { source: "contact", name: "Ada", email: "ada@example.com", subject: "Quote", message: "Hello" },
      "enq-12345678",
      {
        fetchImpl: async (url, init) => {
          seenCall = { url, init };
          return jsonResponse(
            {
              data: {
                id: "1",
                referenceId: "enq_abc123",
                source: "contact",
                status: "received",
                createdAt: "2026-12-28T10:00:00.000Z",
              },
              meta: { replayed: false },
            },
            201
          );
        },
      }
    );

    assert.equal(created.ok, true);
    assert.equal(created.data.referenceId, "enq_abc123");
    assert.equal(seenCall.url, "/api/v1/enquiries/");
    assert.equal(seenCall.init.headers["Idempotency-Key"], "enq-12345678");
    assert.equal(seenCall.init.headers["Content-Type"], "application/json");

    const invalid = await submitEnquiryRequest({}, "enq-12345678", {
      fetchImpl: async () =>
        jsonResponse(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Invalid enquiry payload",
              requestId: "req-1",
              fields: [{ field: "email", message: "must be a valid email address" }],
            },
          },
          422
        ),
    });
    assert.equal(invalid.ok, false);
    assert.equal(invalid.status, 422);
    assert.equal(invalid.fieldErrors.email, "This field must be a valid email address.");
    assert.equal(invalid.resetIntent, false);

    const rateLimited = await submitEnquiryRequest({}, "enq-12345678", {
      fetchImpl: async () => jsonResponse({ error: { code: "RATE_LIMITED" } }, 429),
    });
    assert.equal(rateLimited.ok, false);
    assert.equal(rateLimited.code, "RATE_LIMITED");

    const conflict = await submitEnquiryRequest({}, "enq-12345678", {
      fetchImpl: async () => jsonResponse({ error: { code: "IDEMPOTENCY_CONFLICT" } }, 409),
    });
    assert.equal(conflict.ok, false);
    assert.equal(conflict.resetIntent, true);

    const proxyDown = await submitEnquiryRequest({}, "enq-12345678", {
      fetchImpl: async () =>
        new Response("Bad Gateway", { status: 502, headers: { "Content-Type": "text/plain" } }),
    });
    assert.equal(proxyDown.ok, false);
    assert.equal(proxyDown.code, "SERVICE_UNAVAILABLE");

    const timedOut = await submitEnquiryRequest({}, "enq-12345678", {
      timeoutMs: 25,
      fetchImpl: async (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener("abort", () => {
            const abortError = new Error("aborted");
            abortError.name = "AbortError";
            reject(abortError);
          });
        }),
    });
    assert.equal(timedOut.ok, false);
    assert.equal(timedOut.code, "REQUEST_TIMEOUT");
  });
});
