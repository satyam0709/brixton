import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { createApp } from "../../src/app.js";
import { disconnectDatabase } from "../../src/config/db.js";
import {
  DEFAULT_APPROVED_TARGET,
  DEFAULT_MEDIA_ROOT,
  DEFAULT_SOURCE_PATH,
  runCatalogueImport,
} from "../../src/modules/catalogue/importer.js";
import { EnquiryModel } from "../../src/modules/enquiries/enquiry.model.js";
import { createEnquiryRepository } from "../../src/modules/enquiries/enquiry.repository.js";
import { startServer } from "../../src/server.js";
import { startIsolatedTestDatabase } from "../helpers/testDb.js";

async function withHttpServer(application, run) {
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

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function createPngPlaceholder(mediaRoot, relativeFile) {
  const fullPath = path.join(mediaRoot, relativeFile);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
}

describe("persistence, readiness, shutdown, and idempotent import integration", () => {
  let testDb;

  before(async () => {
    testDb = await startIsolatedTestDatabase("brixton_phase11_test");
  });

  after(async () => {
    if (testDb) {
      await testDb.stop();
    }
  });

  it("reports 503 on /api/v1/ready when DB is disconnected and 200 when connected", async () => {
    const disconnectedConnection = { readyState: 0, db: null };
    const appWithDbDown = createApp({
      catalogueFile: DEFAULT_APPROVED_TARGET,
      databaseConnection: disconnectedConnection,
      nodeEnv: "test",
      allowPreviewContent: false,
    });

    await withHttpServer(appWithDbDown, async (baseUrl) => {
      const healthResponse = await fetch(`${baseUrl}/api/v1/health`);
      assert.equal(healthResponse.status, 200);

      const readyResponse = await fetch(`${baseUrl}/api/v1/ready`);
      assert.equal(readyResponse.status, 503);
      const body = await readyResponse.json();
      assert.equal(body.error.code, "SERVICE_UNAVAILABLE");
      assert.equal(body.error.details.database, "down");
      assert.equal(body.error.details.catalogueStore, "up");
      assert.ok(body.error.requestId);
      assert.equal(JSON.stringify(body).includes("mongodb://"), false);
    });

    const appWithDbUp = createApp({
      catalogueFile: DEFAULT_APPROVED_TARGET,
      databaseConnection: mongoose.connection,
      nodeEnv: "test",
      allowPreviewContent: false,
    });

    await withHttpServer(appWithDbUp, async (baseUrl) => {
      const readyResponse = await fetch(`${baseUrl}/api/v1/ready`);
      assert.equal(readyResponse.status, 200);
      const body = await readyResponse.json();
      assert.equal(body.data.status, "ready");
      assert.equal(body.data.contentStage, "approved");
      assert.equal(body.data.checks.database, "up");
      assert.equal(body.data.checks.catalogueStore, "up");
    });
  });

  it("persists product, category, and contact enquiries with idempotency conflict handling", async () => {
    await testDb.clearCollections(mongoose.connection);
    await EnquiryModel.syncIndexes();
    const repository = createEnquiryRepository(EnquiryModel);

    const productResult = await repository.createEnquiry({
      source: "product",
      email: "Buyer@Example.test",
      productId: "grid-001",
      productNameSnapshot: "Square Nuts",
      message: "Please share available dimensions.",
      idempotencyKey: "idem-product-001",
    });

    assert.equal(productResult.created, true);
    assert.equal(productResult.enquiry.email, "buyer@example.test");
    assert.equal(productResult.enquiry.status, "received");
    assert.equal(productResult.enquiry.deliveryStatus, "pending");
    assert.equal(productResult.enquiry.mailJob.state, "pending");
    assert.equal(productResult.enquiry.mailJob.attempts, 0);
    assert.equal(Number.isNaN(Date.parse(productResult.enquiry.createdAt)), false);

    const retrySamePayload = await repository.createEnquiry({
      source: "product",
      email: "buyer@example.test",
      productId: "grid-001",
      productNameSnapshot: "Square Nuts",
      message: "Please share available dimensions.",
      idempotencyKey: "idem-product-001",
    });
    assert.equal(retrySamePayload.created, false);
    assert.equal(retrySamePayload.enquiry.id, productResult.enquiry.id);

    await assert.rejects(
      () =>
        repository.createEnquiry({
          source: "product",
          email: "buyer@example.test",
          productId: "grid-001",
          productNameSnapshot: "Square Nuts",
          message: "Changed message body.",
          idempotencyKey: "idem-product-001",
        }),
      (error) => error?.code === "IDEMPOTENCY_CONFLICT" && error?.statusCode === 409
    );

    const categoryResult = await repository.createEnquiry({
      source: "category",
      email: "cat-buyer@example.test",
      categorySlug: "bolts",
      message: "Interested in brass bolts.",
      idempotencyKey: "idem-category-001",
    });
    assert.equal(categoryResult.created, true);
    assert.equal(categoryResult.enquiry.categorySlug, "bolts");

    const contactResult = await repository.createEnquiry({
      source: "contact",
      name: "Test Buyer",
      email: "contact@example.test",
      phone: "+91 90000 00000",
      subject: "Catalogue enquiry",
      message: "Please send your catalogue.",
      idempotencyKey: "idem-contact-001",
    });
    assert.equal(contactResult.created, true);
    assert.equal(contactResult.enquiry.phone, "+91 90000 00000");

    assert.equal(await repository.countEnquiries(), 3);
  });

  it("runs importer twice against test data with zero duplicates and zero unrelated mutations", async () => {
    await testDb.clearCollections(mongoose.connection);
    const repository = createEnquiryRepository(EnquiryModel);

    const unrelatedEnquiry = await repository.createEnquiry({
      id: "enq_existing_unrelated",
      source: "contact",
      name: "Unrelated Buyer",
      email: "unrelated@example.test",
      subject: "Existing enquiry",
      message: "Should remain untouched by catalogue imports.",
      idempotencyKey: "idem-unrelated-001",
    });

    const tempDir = makeTempDir("brixton-idempotent-");
    try {
      const mediaRoot = path.join(tempDir, "media");
      createPngPlaceholder(mediaRoot, "products/approved-bolt.png");

      const unrelatedCategory = {
        id: "cat-custom-retained",
        name: "Custom Retained Category",
        slug: "custom-retained",
        legacyPath: "/product-category/custom-retained/",
        sortOrder: 99,
        image: null,
        productCount: 1,
        status: "published",
        approved: true,
        approvalFlags: [],
      };
      const unrelatedProduct = {
        id: "custom-unrelated-001",
        slug: "custom-retained-part",
        legacyPath: "/service/custom-retained-part/",
        categorySlug: "custom-retained",
        name: "Custom Retained Part",
        sortOrder: 99,
        thumbnail: null,
        featuredImage: null,
        overview: "Unrelated approved record that must never be deleted or modified.",
        types: [],
        sections: [{ heading: "Notes", paragraphs: ["Retained record."] }],
        provisionalName: false,
        detailStatus: "Present",
        imageStatus: "Missing",
        status: "published",
        approved: true,
        approvalFlags: [],
        seo: { title: "Custom Retained Part" },
      };

      const targetFile = path.join(tempDir, "approved", "catalogue.json");
      writeJson(targetFile, {
        schemaVersion: 1,
        datasetStage: "approved",
        updatedAt: "2026-12-27T00:00:00.000Z",
        settings: null,
        pages: {},
        categories: [unrelatedCategory],
        products: [unrelatedProduct],
        posts: [],
      });

      const sourceFile = path.join(tempDir, "source.json");
      writeJson(sourceFile, {
        settings: null,
        pages: {},
        categories: [
          {
            id: "cat-bolts",
            name: "Bolts",
            slug: "bolts",
            legacyPath: "/product-category/bolts/",
            sortOrder: 1,
            status: "published",
            approved: true,
          },
          {
            id: "cat-draft",
            name: "Draft Category",
            slug: "draft-cat",
            legacyPath: "/product-category/draft-cat/",
            sortOrder: 2,
            status: "draft",
            approved: false,
          },
        ],
        products: [
          {
            id: "grid-101",
            slug: "brass-bolt",
            legacyPath: "/service/brass-bolt/",
            categorySlug: "bolts",
            name: "Brass Bolt",
            sortOrder: 1,
            thumbnail: {
              src: "/media/products/approved-bolt.png",
              alt: "Brass Bolt",
              width: 300,
              height: 141,
            },
            featuredImage: null,
            overview: "Approved brass bolt.",
            types: [{ name: "Hex", description: "Hex head", image: null }],
            sections: [{ heading: "Applications", items: ["Electrical"] }],
            status: "published",
            approved: true,
          },
          {
            id: "grid-102",
            slug: "pending-part",
            legacyPath: "/service/pending-part/",
            categorySlug: "draft-cat",
            name: "Pending Part",
            sortOrder: 2,
            thumbnail: null,
            featuredImage: null,
            overview: "",
            types: [],
            sections: [],
            provisionalName: true,
            detailStatus: "Empty",
            imageStatus: "Missing",
            status: "draft",
            approved: false,
          },
        ],
        posts: [],
      });

      const firstRun = runCatalogueImport({
        sourcePath: sourceFile,
        targetFile,
        stage: "approved",
        apply: true,
        mediaRoot,
      });

      assert.equal(firstRun.ok, true);
      assert.equal(firstRun.wroteTarget, true);
      assert.equal(firstRun.operations.categories.created, 1);
      assert.equal(firstRun.operations.categories.preservedUnrelated, 1);
      assert.equal(firstRun.operations.products.created, 1);
      assert.equal(firstRun.operations.products.preservedUnrelated, 1);
      assert.equal(firstRun.withheldUnapproved.categories, 1);
      assert.equal(firstRun.withheldUnapproved.products, 1);
      assert.equal(firstRun.missingMediaReport.productsMissingPrimaryImageCount, 1);
      assert.equal(firstRun.missingMediaReport.productsThumbnailOnlyCount, 1);

      const afterFirstContent = fs.readFileSync(targetFile, "utf8");
      const afterFirstDoc = JSON.parse(afterFirstContent);
      assert.equal(afterFirstDoc.products.length, 2);
      assert.equal(afterFirstDoc.categories.length, 2);
      assert.deepEqual(
        afterFirstDoc.products.find((item) => item.id === "custom-unrelated-001"),
        unrelatedProduct
      );
      assert.deepEqual(
        afterFirstDoc.categories.find((item) => item.id === "cat-custom-retained"),
        unrelatedCategory
      );

      const secondRun = runCatalogueImport({
        sourcePath: sourceFile,
        targetFile,
        stage: "approved",
        apply: true,
        mediaRoot,
      });

      assert.equal(secondRun.ok, true);
      assert.equal(secondRun.wroteTarget, false);
      assert.equal(secondRun.operations.categories.created, 0);
      assert.equal(secondRun.operations.categories.updated, 0);
      assert.equal(secondRun.operations.categories.unchanged, 1);
      assert.equal(secondRun.operations.categories.preservedUnrelated, 1);
      assert.equal(secondRun.operations.products.created, 0);
      assert.equal(secondRun.operations.products.updated, 0);
      assert.equal(secondRun.operations.products.unchanged, 1);
      assert.equal(secondRun.operations.products.preservedUnrelated, 1);

      const afterSecondContent = fs.readFileSync(targetFile, "utf8");
      assert.equal(afterSecondContent, afterFirstContent);

      const retainedEnquiry = await repository.findById("enq_existing_unrelated");
      assert.deepEqual(retainedEnquiry, unrelatedEnquiry.enquiry);
      assert.equal(await repository.countEnquiries(), 1);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("reports real fixture counts and missing media accurately in dry-run mode", () => {
    const report = runCatalogueImport({
      sourcePath: DEFAULT_SOURCE_PATH,
      targetFile: DEFAULT_APPROVED_TARGET,
      stage: "approved",
      apply: false,
      mediaRoot: DEFAULT_MEDIA_ROOT,
    });

    assert.equal(report.ok, true);
    assert.equal(report.wroteTarget, false);
    assert.deepEqual(report.sourceCounts, {
      settings: 1,
      pages: 4,
      categories: 8,
      products: 50,
      posts: 4,
    });
    assert.equal(report.withheldUnapproved.products, 50);
    assert.equal(report.missingMediaReport.missingFilesOnDisk.length, 0);
    assert.equal(report.missingMediaReport.productsMissingPrimaryImageCount, 26);
    assert.equal(report.missingMediaReport.productsThumbnailOnlyCount, 19);
    assert.ok(report.unresolvedCount >= 67);
  });

  it("shuts down HTTP server and Mongoose cleanly on SIGTERM", async () => {
    await disconnectDatabase();
    const signalTarget = new EventEmitter();
    const logs = [];
    const logger = {
      log: (msg) => logs.push(msg),
      error: (msg) => logs.push(msg),
    };

    const instance = await startServer({
      envSource: {
        NODE_ENV: "test",
        PORT: "5000",
        APP_ORIGIN: "http://localhost:3000",
        MONGODB_URI: testDb.uri,
        DB_CONNECT_TIMEOUT_MS: "5000",
        SHUTDOWN_TIMEOUT_MS: "5000",
        ALLOW_PREVIEW_CONTENT: "false",
      },
      envOverrides: {
        port: 0,
      },
      signalTarget,
      exitOnSignal: false,
      logger,
    });

    const readyResponse = await fetch(`http://127.0.0.1:${instance.port}/api/v1/ready`);
    assert.equal(readyResponse.status, 200);
    assert.equal(mongoose.connection.readyState, 1);

    const closedPromise = new Promise((resolve) => {
      instance.httpServer.once("close", resolve);
    });

    signalTarget.emit("SIGTERM");
    await instance.shutdown("SIGTERM");
    await closedPromise;

    assert.equal(instance.httpServer.listening, false);
    assert.equal(mongoose.connection.readyState, 0);
    assert.ok(logs.some((line) => /shutdown complete/i.test(line)));
  });
});
