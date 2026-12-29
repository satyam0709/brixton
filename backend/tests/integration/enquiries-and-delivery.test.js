import assert from "node:assert/strict";
import fs from "node:fs";
import { after, before, beforeEach, describe, it } from "node:test";
import mongoose from "mongoose";
import { createApp } from "../../src/app.js";
import { processDueEnquiryMailJobs } from "../../src/jobs/sendEnquiries.js";
import { createCatalogueStore } from "../../src/modules/catalogue/catalogueStore.js";
import {
  DEFAULT_MEDIA_ROOT,
  DEFAULT_PREVIEW_TARGET,
  DEFAULT_SOURCE_PATH,
  runCatalogueImport,
} from "../../src/modules/catalogue/importer.js";
import { createPublicContentService } from "../../src/modules/content/publicContent.service.js";
import { EnquiryModel } from "../../src/modules/enquiries/enquiry.model.js";
import { inspectFailedEnquiryJobs, requeueFailedEnquiryJob } from "../../src/modules/enquiries/enquiry.operator.js";
import { createEnquiryRepository } from "../../src/modules/enquiries/enquiry.repository.js";
import { createCaptureTransport } from "../../src/modules/mail/mailTransport.js";
import { startIsolatedTestDatabase } from "../helpers/testDb.js";

const APP_ORIGIN = "http://localhost:3000";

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

async function postEnquiry(baseUrl, payload, { idempotencyKey, origin = APP_ORIGIN, contentType = "application/json" } = {}) {
  const headers = {
    "content-type": contentType,
  };
  if (idempotencyKey !== undefined) {
    headers["idempotency-key"] = idempotencyKey;
  }
  if (origin !== null) {
    headers.origin = origin;
  }
  return fetch(`${baseUrl}/api/v1/enquiries`, {
    method: "POST",
    headers,
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
  });
}

describe("enquiries persistence, anti-spam, idempotency, retry worker, and operator inspector", () => {
  let testDb;
  let enquiryRepository;
  let previewCatalogueStore;
  let previewContentService;

  const workerEnv = {
    mailFrom: "noreply@brixton.test",
    enquiryTo: "sales@brixton.test",
    mailMaxAttempts: 2,
    mailLeaseMs: 10000,
    mailRetryBaseMs: 5000,
    smtpUser: "smtp-test-user",
    smtpPass: "smtp-super-secret",
  };

  before(async () => {
    if (!fs.existsSync(DEFAULT_PREVIEW_TARGET)) {
      const result = runCatalogueImport({
        sourcePath: DEFAULT_SOURCE_PATH,
        targetFile: DEFAULT_PREVIEW_TARGET,
        stage: "preview",
        apply: true,
        mediaRoot: DEFAULT_MEDIA_ROOT,
      });
      assert.equal(result.ok, true);
    }
    testDb = await startIsolatedTestDatabase("brixton_phase13_test");
    await EnquiryModel.syncIndexes();
    enquiryRepository = createEnquiryRepository(EnquiryModel);
    previewCatalogueStore = createCatalogueStore({
      catalogueFile: DEFAULT_PREVIEW_TARGET,
      nodeEnv: "test",
      allowPreviewContent: true,
    });
    previewContentService = createPublicContentService({
      catalogueStore: previewCatalogueStore,
      nodeEnv: "test",
      allowPreviewContent: true,
    });
  });

  beforeEach(async () => {
    await testDb.clearCollections(mongoose.connection);
  });

  after(async () => {
    if (testDb) {
      await testDb.stop();
    }
  });

  function createPreviewApp(overrides = {}) {
    return createApp({
      nodeEnv: "test",
      allowPreviewContent: true,
      catalogueFile: DEFAULT_PREVIEW_TARGET,
      catalogueStore: previewCatalogueStore,
      enquiryRepository,
      databaseConnection: mongoose.connection,
      appOrigin: APP_ORIGIN,
      ...overrides,
    });
  }

  it("persists product, contact, and category enquiries atomically and delivers escaped notifications via capture transport", async () => {
    const captureTransport = createCaptureTransport();
    const app = createPreviewApp();

    await withServer(app, async (baseUrl) => {
      const productRes = await postEnquiry(
        baseUrl,
        {
          source: "product",
          email: "Buyer@Example.test",
          productId: "grid-001",
          message: "Please share dimensions <script>alert(1)</script>.",
        },
        { idempotencyKey: "prod-req-0001" }
      );
      assert.equal(productRes.status, 201);
      const productReceipt = await productRes.json();
      assert.equal(productReceipt.data.status, "received");
      assert.equal(productReceipt.data.referenceId, productReceipt.data.id);
      assert.equal(productReceipt.meta.replayed, false);
      assert.equal("deliveryStatus" in productReceipt.data, false);
      assert.equal("mailJob" in productReceipt.data, false);

      const storedProduct = await enquiryRepository.findById(productReceipt.data.id);
      assert.equal(storedProduct.productNameSnapshot, "Square Nuts");
      assert.equal(storedProduct.deliveryStatus, "pending");
      assert.equal(storedProduct.mailJob.state, "pending");

      const contactRes = await postEnquiry(
        baseUrl,
        {
          source: "contact",
          name: "Test Buyer",
          email: "contact@example.test",
          phone: "+91 98989 67165",
          subject: "Catalogue enquiry",
          message: "Please send your brass catalogue.",
        },
        { idempotencyKey: "contact-req-0001" }
      );
      assert.equal(contactRes.status, 201);
      const contactReceipt = await contactRes.json();
      const storedContact = await enquiryRepository.findById(contactReceipt.data.id);
      assert.equal(storedContact.phone, "+91 98989 67165");

      const categoryRes = await postEnquiry(
        baseUrl,
        {
          source: "category",
          email: "catbuyer@example.test",
          categorySlug: "bolts",
          message: "Bulk pricing request for bolts.",
        },
        { idempotencyKey: "cat-req-0001" }
      );
      assert.equal(categoryRes.status, 201);

      const batch = await processDueEnquiryMailJobs({
        enquiryRepository,
        contentService: previewContentService,
        mailTransport: captureTransport,
        env: workerEnv,
      });
      assert.deepEqual(batch, {
        claimed: 3,
        sent: 3,
        retried: 0,
        failed: 0,
        expiredLeases: 0,
      });

      const captured = captureTransport.getCapturedMessages();
      assert.equal(captured.length, 3);
      assert.ok(captured.every((msg) => msg.from === "noreply@brixton.test"));
      assert.ok(captured.every((msg) => msg.to === "sales@brixton.test"));
      const productMail = captured.find((msg) => msg.replyTo === "buyer@example.test");
      assert.ok(productMail.subject.includes("Square Nuts"));
      assert.equal(productMail.html.includes("<script>"), false);
      assert.ok(productMail.html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
      const categoryMail = captured.find((msg) => msg.replyTo === "catbuyer@example.test");
      assert.ok(categoryMail.subject.includes("Category: Bolts"));
    });
  });

  it("rejects bad email, header injection, arbitrary recipients, honeypot, unknown product/category, bad origin, 415, and 413", async () => {
    const app = createPreviewApp({ enquiryBodyLimit: "512b" });

    await withServer(app, async (baseUrl) => {
      const badCases = [
        {
          name: "bad email",
          payload: { source: "product", email: "not-an-email", productId: "grid-001", message: "Hi" },
          key: "bad-case-0001",
          expectedStatus: 422,
          expectedField: "email",
        },
        {
          name: "header injection email",
          payload: {
            source: "product",
            email: "buyer@example.test\r\nBcc:evil@example.test",
            productId: "grid-001",
            message: "Hi",
          },
          key: "bad-case-0002",
          expectedStatus: 422,
          expectedField: "email",
        },
        {
          name: "arbitrary recipient field",
          payload: {
            source: "product",
            email: "buyer@example.test",
            productId: "grid-001",
            message: "Hi",
            to: "override@evil.test",
          },
          key: "bad-case-0003",
          expectedStatus: 422,
          expectedField: "to",
        },
        {
          name: "honeypot filled",
          payload: {
            source: "product",
            email: "buyer@example.test",
            productId: "grid-001",
            message: "Buy links",
            website: "https://spam.example",
          },
          key: "bad-case-0004",
          expectedStatus: 422,
          expectedField: "website",
        },
        {
          name: "unknown product",
          payload: {
            source: "product",
            email: "buyer@example.test",
            productId: "grid-999",
            message: "Do you sell this?",
          },
          key: "bad-case-0005",
          expectedStatus: 422,
          expectedField: "productId",
        },
        {
          name: "unknown category",
          payload: {
            source: "category",
            email: "buyer@example.test",
            categorySlug: "does-not-exist",
            message: "Need parts",
          },
          key: "bad-case-0006",
          expectedStatus: 422,
          expectedField: "categorySlug",
        },
        {
          name: "missing Idempotency-Key",
          payload: {
            source: "product",
            email: "buyer@example.test",
            productId: "grid-001",
            message: "Need quote",
          },
          key: undefined,
          expectedStatus: 422,
          expectedField: "Idempotency-Key",
        },
      ];

      for (const testCase of badCases) {
        const res = await postEnquiry(baseUrl, testCase.payload, {
          idempotencyKey: testCase.key,
        });
        assert.equal(res.status, testCase.expectedStatus, testCase.name);
        const body = await res.json();
        assert.equal(body.error.code, "VALIDATION_ERROR", testCase.name);
        assert.ok(
          body.error.fields.some((entry) => entry.field === testCase.expectedField),
          `${testCase.name} expected field ${testCase.expectedField}`
        );
      }

      const crossOriginRes = await postEnquiry(
        baseUrl,
        { source: "product", email: "buyer@example.test", productId: "grid-001", message: "Hi" },
        { idempotencyKey: "bad-origin-0001", origin: "https://attacker.example" }
      );
      assert.equal(crossOriginRes.status, 403);
      assert.equal((await crossOriginRes.json()).error.code, "FORBIDDEN_ORIGIN");

      const wrongTypeRes = await postEnquiry(
        baseUrl,
        "source=product&email=buyer@example.test",
        { idempotencyKey: "bad-type-0001", contentType: "text/plain" }
      );
      assert.equal(wrongTypeRes.status, 415);
      assert.equal((await wrongTypeRes.json()).error.code, "UNSUPPORTED_MEDIA_TYPE");

      const largeRes = await postEnquiry(
        baseUrl,
        {
          source: "product",
          email: "buyer@example.test",
          productId: "grid-001",
          message: "x".repeat(1200),
        },
        { idempotencyKey: "too-large-0001" }
      );
      assert.equal(largeRes.status, 413);
      assert.equal((await largeRes.json()).error.code, "PAYLOAD_TOO_LARGE");

      assert.equal(await enquiryRepository.countEnquiries(), 0);
    });

    const prodApp = createApp({
      nodeEnv: "production",
      allowPreviewContent: false,
      appOrigin: APP_ORIGIN,
      databaseConnection: mongoose.connection,
      enquiryRepository,
      catalogueStore: {
        checkReadiness: () => ({ ready: true, status: "up", stage: "approved" }),
        getSnapshot: () => ({
          schemaVersion: 1,
          datasetStage: "approved",
          settings: null,
          pages: {},
          categories: [],
          products: [
            {
              id: "grid-draft",
              slug: "draft-part",
              legacyPath: "/service/draft-part/",
              categorySlug: "bolts",
              name: "Draft Part",
              status: "draft",
              approved: false,
            },
          ],
          posts: [],
        }),
      },
    });

    await withServer(prodApp, async (baseUrl) => {
      const noOriginRes = await postEnquiry(
        baseUrl,
        { source: "contact", name: "A", email: "a@example.test", subject: "S", message: "M" },
        { idempotencyKey: "prod-no-origin-1", origin: null }
      );
      assert.equal(noOriginRes.status, 403);

      const draftProductRes = await postEnquiry(
        baseUrl,
        { source: "product", email: "buyer@example.test", productId: "grid-draft", message: "Hi" },
        { idempotencyKey: "prod-draft-0001", origin: APP_ORIGIN }
      );
      assert.equal(draftProductRes.status, 422);
      assert.equal(await enquiryRepository.countEnquiries(), 0);
    });
  });

  it("handles sequential retries, conflicts, and simultaneous duplicate submissions with exactly one DB record", async () => {
    const app = createPreviewApp();
    const payload = {
      source: "product",
      email: "dup@example.test",
      productId: "grid-001",
      message: "Concurrent duplicate submission test.",
    };

    await withServer(app, async (baseUrl) => {
      const parallelResponses = await Promise.all(
        Array.from({ length: 8 }, () =>
          postEnquiry(baseUrl, payload, { idempotencyKey: "simultaneous-key-01" })
        )
      );
      const statuses = parallelResponses.map((response) => response.status);
      const bodies = await Promise.all(parallelResponses.map((response) => response.json()));

      assert.equal(statuses.filter((code) => code === 201).length, 1);
      assert.equal(statuses.filter((code) => code === 200).length, 7);
      const uniqueIds = new Set(bodies.map((body) => body.data.referenceId));
      assert.equal(uniqueIds.size, 1);
      assert.equal(await enquiryRepository.countEnquiries(), 1);

      const replayRes = await postEnquiry(baseUrl, payload, {
        idempotencyKey: "simultaneous-key-01",
      });
      assert.equal(replayRes.status, 200);
      const replayBody = await replayRes.json();
      assert.equal(replayBody.meta.replayed, true);
      assert.equal(replayBody.data.referenceId, bodies[0].data.referenceId);

      const conflictRes = await postEnquiry(
        baseUrl,
        { ...payload, message: "Modified payload with same key." },
        { idempotencyKey: "simultaneous-key-01" }
      );
      assert.equal(conflictRes.status, 409);
      assert.equal((await conflictRes.json()).error.code, "IDEMPOTENCY_CONFLICT");
      assert.equal(await enquiryRepository.countEnquiries(), 1);
    });
  });

  it("enforces server-side throttling (429) and fails cleanly on DB outage (503)", async () => {
    const throttledApp = createPreviewApp({
      enquiryRateLimitMax: 3,
      enquiryRateLimitWindowMs: 60000,
    });

    await withServer(throttledApp, async (baseUrl) => {
      for (let index = 1; index <= 3; index += 1) {
        const res = await postEnquiry(
          baseUrl,
          {
            source: "contact",
            name: `Buyer ${index}`,
            email: `buyer${index}@example.test`,
            subject: "Quote",
            message: "Testing throttle",
          },
          { idempotencyKey: `throttle-key-000${index}` }
        );
        assert.equal(res.status, 201);
      }

      const blockedRes = await postEnquiry(
        baseUrl,
        {
          source: "contact",
          name: "Buyer 4",
          email: "buyer4@example.test",
          subject: "Quote",
          message: "Should be throttled",
        },
        { idempotencyKey: "throttle-key-0004" }
      );
      assert.equal(blockedRes.status, 429);
      assert.ok(Number(blockedRes.headers.get("retry-after")) >= 1);
      assert.equal((await blockedRes.json()).error.code, "RATE_LIMITED");
      assert.equal(await enquiryRepository.countEnquiries(), 3);
    });

    const dbDownApp = createPreviewApp({
      databaseConnection: { readyState: 0, db: null },
    });

    await withServer(dbDownApp, async (baseUrl) => {
      const res = await postEnquiry(
        baseUrl,
        {
          source: "product",
          email: "buyer@example.test",
          productId: "grid-001",
          message: "DB outage test",
        },
        { idempotencyKey: "db-down-key-0001" }
      );
      assert.equal(res.status, 503);
      const body = await res.json();
      assert.equal(body.error.code, "SERVICE_UNAVAILABLE");
      assert.ok(body.error.requestId);
    });
  });

  it("keeps durable pending jobs on provider failure, retries with backoff, reclaims expired leases, alerts on exhaustion, and redacts operator inspection", async () => {
    const app = createPreviewApp();
    let referenceId;

    await withServer(app, async (baseUrl) => {
      const res = await postEnquiry(
        baseUrl,
        {
          source: "contact",
          name: "Retry Buyer",
          email: "retry-buyer@example.test",
          subject: "Need brass parts",
          message: "Private buyer message body must not appear in logs.",
        },
        { idempotencyKey: "retry-flow-0001" }
      );
      assert.equal(res.status, 201);
      referenceId = (await res.json()).data.referenceId;
    });

    const failingTransport = {
      async sendMail() {
        const error = new Error(
          "SMTP auth failed for smtp-test-user pass smtp-super-secret user admin@brixton.test"
        );
        error.code = "EAUTH";
        throw error;
      },
    };

    const t0 = new Date("2026-12-28T06:00:00.000Z");
    await EnquiryModel.updateOne(
      { id: referenceId },
      { $set: { "mailJob.nextAttemptAt": t0 } }
    );

    const firstAttempt = await processDueEnquiryMailJobs({
      enquiryRepository,
      contentService: previewContentService,
      mailTransport: failingTransport,
      env: workerEnv,
      now: t0,
    });
    assert.deepEqual(firstAttempt, {
      claimed: 1,
      sent: 0,
      retried: 1,
      failed: 0,
      expiredLeases: 0,
    });

    const afterFail1 = await enquiryRepository.findById(referenceId);
    assert.equal(afterFail1.deliveryStatus, "pending");
    assert.equal(afterFail1.mailJob.state, "pending");
    assert.equal(afterFail1.mailJob.attempts, 1);
    assert.equal(afterFail1.mailJob.lastError.includes("smtp-super-secret"), false);
    assert.equal(afterFail1.mailJob.lastError.includes("admin@brixton.test"), false);
    assert.ok(afterFail1.mailJob.lastError.includes("<redacted-secret>"));
    assert.ok(afterFail1.mailJob.lastError.includes("<redacted-email>"));

    const tooEarly = await processDueEnquiryMailJobs({
      enquiryRepository,
      contentService: previewContentService,
      mailTransport: createCaptureTransport(),
      env: workerEnv,
      now: new Date(t0.getTime() + 1000),
    });
    assert.equal(tooEarly.claimed, 0);

    const alerts = [];
    const t1 = new Date(Date.parse(afterFail1.mailJob.nextAttemptAt));
    const exhaustedAttempt = await processDueEnquiryMailJobs({
      enquiryRepository,
      contentService: previewContentService,
      mailTransport: failingTransport,
      env: workerEnv,
      now: t1,
      onPermanentFailure: (alert) => alerts.push(alert),
    });
    assert.equal(exhaustedAttempt.failed, 1);
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].enquiryId, referenceId);
    assert.equal(JSON.stringify(alerts[0]).includes("Private buyer message"), false);

    const operatorReport = await inspectFailedEnquiryJobs({
      enquiryRepository,
    });
    assert.equal(operatorReport.count, 1);
    const failedItem = operatorReport.items[0];
    assert.equal(failedItem.id, referenceId);
    assert.equal(failedItem.mailState, "failed");
    assert.equal(failedItem.senderHint, "r***@example.test");
    assert.equal("message" in failedItem, false);
    assert.equal("name" in failedItem, false);
    assert.equal("phone" in failedItem, false);
    assert.equal("subject" in failedItem, false);
    assert.equal("email" in failedItem, false);

    const requeued = await requeueFailedEnquiryJob({
      enquiryRepository,
      enquiryId: referenceId,
      now: t1,
    });
    assert.equal(requeued.mailState, "pending");
    assert.equal(requeued.attempts, 0);

    await EnquiryModel.updateOne(
      { id: referenceId },
      {
        $set: {
          deliveryStatus: "sending",
          "mailJob.state": "leased",
          "mailJob.leaseUntil": new Date(t1.getTime() - 1000),
          "mailJob.attempts": 1,
        },
      }
    );

    const captureTransport = createCaptureTransport();
    const reclaimed = await processDueEnquiryMailJobs({
      enquiryRepository,
      contentService: previewContentService,
      mailTransport: captureTransport,
      env: workerEnv,
      now: t1,
    });
    assert.equal(reclaimed.claimed, 1);
    assert.equal(reclaimed.sent, 1);
    assert.equal(captureTransport.getCapturedMessages().length, 1);
    const delivered = await enquiryRepository.findById(referenceId);
    assert.equal(delivered.deliveryStatus, "sent");
    assert.equal(delivered.mailJob.state, "sent");
    assert.equal(delivered.mailJob.lastError, null);
  });
});
