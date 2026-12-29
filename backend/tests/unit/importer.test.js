import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, it } from "node:test";
import { createCatalogueStore } from "../../src/modules/catalogue/catalogueStore.js";
import { runCatalogueImport } from "../../src/modules/catalogue/importer.js";

const tempDirs = [];

function makeTempDir(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function createSampleMedia(mediaRoot, relativeFile) {
  const fullPath = path.join(mediaRoot, relativeFile);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("catalogue importer and preview isolation", () => {
  it("rejects raw HTTrack dump directories and HTML files", () => {
    const dumpDir = makeTempDir("brixton-httrack-");
    fs.writeFileSync(path.join(dumpDir, "hts-log.txt"), "HTTrack log", "utf8");
    fs.writeFileSync(path.join(dumpDir, "index.html"), "<html></html>", "utf8");

    assert.throws(
      () =>
        runCatalogueImport({
          sourcePath: dumpDir,
          targetFile: path.join(dumpDir, "out.json"),
          stage: "preview",
        }),
      (error) => error?.code === "HTTRACK_DUMP_FORBIDDEN"
    );

    assert.throws(
      () =>
        runCatalogueImport({
          sourcePath: path.join(dumpDir, "index.html"),
          targetFile: path.join(dumpDir, "out.json"),
          stage: "preview",
        }),
      (error) => error?.code === "HTTRACK_DUMP_FORBIDDEN"
    );
  });

  it("runs dry-run without writing target and reports unresolved and missing media", () => {
    const root = makeTempDir("brixton-dryrun-");
    const mediaRoot = path.join(root, "media");
    const sourceFile = path.join(root, "source.json");
    const targetFile = path.join(root, "approved", "catalogue.json");

    createSampleMedia(mediaRoot, "products/sample-thumb.png");

    writeJson(sourceFile, {
      categories: [
        {
          id: "cat-fasteners",
          name: "Fasteners",
          slug: "fasteners",
          legacyPath: "/product-category/fasteners/",
          sortOrder: 1,
          status: "published",
          approved: true,
        },
      ],
      products: [
        {
          id: "prod-001",
          slug: "hex-nut",
          legacyPath: "/service/hex-nut/",
          categorySlug: "fasteners",
          name: "Hex Nut",
          sortOrder: 1,
          thumbnail: {
            src: "/media/products/sample-thumb.png",
            alt: "Hex Nut",
            width: 300,
            height: 141,
          },
          featuredImage: null,
          overview: "Precision hex nut.",
          types: [{ name: "Standard", description: "General use", image: null }],
          sections: [{ heading: "Applications", items: ["Machinery"] }],
          status: "published",
          approved: true,
        },
        {
          id: "prod-002",
          slug: "flange-nut",
          legacyPath: "/service/flange-nut/",
          categorySlug: "fasteners",
          name: "Flange Nut",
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
      pages: {},
      settings: null,
    });

    const report = runCatalogueImport({
      sourcePath: sourceFile,
      targetFile,
      stage: "approved",
      apply: false,
      mediaRoot,
    });

    assert.equal(report.ok, true);
    assert.equal(report.mode, "dry-run");
    assert.equal(report.wroteTarget, false);
    assert.equal(fs.existsSync(targetFile), false);
    assert.equal(report.operations.products.created, 1);
    assert.equal(report.withheldUnapproved.products, 1);
    assert.equal(report.missingMediaReport.productsMissingPrimaryImageCount, 1);
    assert.equal(report.missingMediaReport.productsThumbnailOnlyCount, 1);
    assert.equal(report.missingMediaReport.missingFilesOnDisk.length, 0);
    assert.ok(report.unresolvedCount >= 2);
  });

  it("detects duplicate IDs, duplicate legacyPaths, cross-ID conflicts, and unknown categories", () => {
    const root = makeTempDir("brixton-dups-");
    const mediaRoot = path.join(root, "media");
    const sourceFile = path.join(root, "source.json");
    const targetFile = path.join(root, "target.json");

    writeJson(targetFile, {
      schemaVersion: 1,
      datasetStage: "preview",
      updatedAt: "2026-12-28T00:00:00.000Z",
      settings: null,
      pages: {},
      categories: [
        {
          id: "cat-bolts",
          name: "Bolts",
          slug: "bolts",
          legacyPath: "/product-category/bolts/",
          sortOrder: 1,
          image: null,
          productCount: 1,
          status: "draft",
          approved: false,
          approvalFlags: ["unapproved-draft"],
        },
      ],
      products: [
        {
          id: "grid-001",
          slug: "existing-bolt",
          legacyPath: "/service/existing-bolt/",
          categorySlug: "bolts",
          name: "Existing Bolt",
          sortOrder: 1,
          thumbnail: null,
          featuredImage: null,
          overview: "Existing.",
          types: [],
          sections: [],
          provisionalName: false,
          detailStatus: "Present",
          imageStatus: "Missing",
          status: "draft",
          approved: false,
          approvalFlags: ["unapproved-draft"],
          seo: {},
        },
      ],
      posts: [],
    });

    writeJson(sourceFile, {
      categories: [
        {
          id: "cat-dup-a",
          name: "Cat A",
          slug: "dup-cat",
          legacyPath: "/product-category/dup-cat/",
          sortOrder: 2,
          status: "draft",
        },
        {
          id: "cat-dup-b",
          name: "Cat B",
          slug: "dup-cat",
          legacyPath: "/product-category/dup-cat-b/",
          sortOrder: 3,
          status: "draft",
        },
      ],
      products: [
        {
          id: "grid-900",
          slug: "existing-bolt",
          legacyPath: "/service/existing-bolt/",
          categorySlug: "bolts",
          name: "Colliding Bolt",
          sortOrder: 2,
          overview: "Collision.",
          types: [],
          sections: [],
          status: "draft",
        },
        {
          id: "grid-901",
          slug: "orphan-part",
          legacyPath: "/service/orphan-part/",
          categorySlug: "missing-cat",
          name: "Orphan Part",
          sortOrder: 3,
          overview: "Unknown category.",
          types: [],
          sections: [],
          status: "draft",
        },
        {
          id: "grid-901",
          slug: "orphan-part-dup",
          legacyPath: "/service/orphan-part-dup/",
          categorySlug: "bolts",
          name: "Duplicate ID",
          sortOrder: 4,
          overview: "Duplicate ID.",
          types: [],
          sections: [],
          status: "draft",
        },
      ],
      posts: [],
      pages: {},
      settings: null,
    });

    const report = runCatalogueImport({
      sourcePath: sourceFile,
      targetFile,
      stage: "preview",
      apply: true,
      mediaRoot,
    });

    assert.equal(report.ok, false);
    assert.equal(report.wroteTarget, false);
    assert.ok(report.duplicateErrors.length >= 3);
    assert.equal(report.categoryErrors.length, 1);
    assert.equal(report.categoryErrors[0].code, "UNKNOWN_CATEGORY");
  });

  it("allows identical product slugs under /service/ and /products/ prefixes", () => {
    const root = makeTempDir("brixton-prefix-");
    const mediaRoot = path.join(root, "media");
    const sourceFile = path.join(root, "source.json");
    const targetFile = path.join(root, "preview.json");

    writeJson(sourceFile, {
      categories: [
        {
          id: "cat-brass",
          name: "Brass",
          slug: "brass",
          legacyPath: "/product-category/brass/",
          sortOrder: 1,
          status: "draft",
        },
      ],
      products: [
        {
          id: "p-service",
          slug: "brass-reducer",
          legacyPath: "/service/brass-reducer/",
          categorySlug: "brass",
          name: "Brass Reducer Service",
          sortOrder: 1,
          overview: "Service prefix item.",
          types: [],
          sections: [],
          status: "draft",
        },
        {
          id: "p-products",
          slug: "brass-reducer",
          legacyPath: "/products/brass-reducer/",
          categorySlug: "brass",
          name: "Brass Reducer Product",
          sortOrder: 2,
          overview: "Products prefix item.",
          types: [],
          sections: [],
          status: "draft",
        },
      ],
      posts: [],
      pages: {},
      settings: null,
    });

    const report = runCatalogueImport({
      sourcePath: sourceFile,
      targetFile,
      stage: "preview",
      apply: true,
      mediaRoot,
    });

    assert.equal(report.ok, true);
    assert.equal(report.wroteTarget, true);
    assert.equal(report.duplicateErrors.length, 0);
    assert.equal(report.operations.products.created, 2);
  });

  it("isolates preview catalogue files from production catalogueStore", () => {
    const root = makeTempDir("brixton-isolation-");
    const previewFile = path.join(root, "preview.json");
    writeJson(previewFile, {
      schemaVersion: 1,
      datasetStage: "preview",
      updatedAt: "2026-12-28T00:00:00.000Z",
      settings: null,
      pages: {},
      categories: [],
      products: [],
      posts: [],
    });

    const productionStore = createCatalogueStore({
      catalogueFile: previewFile,
      nodeEnv: "production",
      allowPreviewContent: false,
    });

    const readiness = productionStore.checkReadiness();
    assert.equal(readiness.ready, false);
    assert.equal(readiness.status, "down");
    assert.throws(() => productionStore.getSnapshot(), /forbidden|approved/i);

    const previewStore = createCatalogueStore({
      catalogueFile: previewFile,
      nodeEnv: "development",
      allowPreviewContent: true,
    });
    assert.equal(previewStore.checkReadiness().ready, true);
  });
});
