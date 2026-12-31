import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { parseCsv } from "../src/lib/content/csv.js";
import {
  ALLOWED_ARTICLE_SLUGS,
  getAllowedArticleSlugs,
  getCategories,
  getPage,
  getPostBySlug,
  getPosts,
  getProductByPath,
  getProducts,
  getSettings,
} from "../src/lib/content/fixture-adapter.js";

const testDir = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(testDir, "..");
const repoRoot = path.resolve(frontendRoot, "..");
const manifestPath = path.join(
  frontendRoot,
  "src",
  "lib",
  "content",
  "generated",
  "media-manifest.json"
);
const unmatchedReportPath = path.join(
  repoRoot,
  "artifacts",
  "phase-02",
  "unmatched-blocks-report.json"
);
const reconciliationCsvPath = path.join(
  repoRoot,
  "artifacts",
  "phase-02",
  "reconciliation.csv"
);

function listFilesRelative(rootDir, currentDir = rootDir) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFilesRelative(rootDir, fullPath));
    } else if (entry.isFile()) {
      files.push(path.relative(rootDir, fullPath).replaceAll("\\", "/"));
    }
  }
  return files;
}

describe("Phase 02 catalogue and asset adapter", () => {
  it("exposes all 50 unique product IDs, slugs, and legacy paths", () => {
    const result = getProducts({ limit: 100 });
    assert.equal(result.meta.total, 50);
    assert.equal(result.data.length, 50);
    assert.equal(new Set(result.data.map((item) => item.id)).size, 50);
    assert.equal(new Set(result.data.map((item) => item.slug)).size, 50);
    assert.equal(new Set(result.data.map((item) => item.legacyPath)).size, 50);
    assert.ok(result.data.every((item) => item.status === "draft"));
    assert.ok(
      result.data.every(
        (item) => item.legacyPath.startsWith("/") && item.legacyPath.endsWith("/")
      )
    );
    assert.ok(result.data.every((item) => !("sourceBlocks" in item)));
    assert.equal(result.data[0].id, "grid-001");
    assert.equal(result.data[49].id, "grid-050");
  });

  it("filters across all eight categories with totals summing to 50", () => {
    const categories = getCategories();
    assert.equal(categories.data.length, 8);
    assert.equal(categories.meta.total, 8);

    let sum = 0;
    for (const category of categories.data) {
      const filtered = getProducts({ category: category.slug, limit: 100 });
      assert.equal(filtered.meta.total, category.productCount);
      assert.equal(filtered.data.length, category.productCount);
      assert.ok(filtered.data.every((item) => item.categorySlug === category.slug));
      sum += filtered.meta.total;
    }
    assert.equal(sum, 50);
  });

  it("separates 44 populated details from six missing and flags provisional names", () => {
    const products = getProducts({ limit: 100 }).data;
    const populated = products.filter((item) => item.detailStatus === "Present");
    const missing = products.filter((item) => item.detailStatus === "Empty");

    assert.equal(populated.length, 44);
    assert.equal(missing.length, 6);

    for (const item of populated) {
      assert.ok(item.overview.length > 0, `${item.id} missing overview`);
      assert.ok(item.types.length > 0, `${item.id} missing types`);
      assert.ok(item.sections.length > 0, `${item.id} missing sections`);
    }

    for (const item of missing) {
      assert.equal(item.overview, "");
      assert.deepEqual(item.types, []);
      assert.deepEqual(item.sections, []);
      assert.equal(item.provisionalName, true);
    }
  });

  it("parses Square Nuts into four types and four sections", () => {
    const response = getProductByPath("service", "square-nuts");
    assert.ok(response);
    const product = response.data;
    assert.equal(product.id, "grid-001");
    assert.equal(product.thumbnail?.src, "/media/products/square-nuts.webp");
    assert.equal(product.featuredImage?.src, "/media/products/square-nuts.webp");
    assert.deepEqual(
      product.types.map((type) => type.name),
      [
        "Standard Square Nuts",
        "Metric Square Nuts",
        "Heavy-Duty Square Nuts",
        "Thin Square Nuts",
      ]
    );
    assert.ok(product.types.every((type) => type.description.length > 0));
    assert.deepEqual(
      product.sections.map((section) => section.heading),
      [
        "Applications",
        "Installation Tips",
        "Maintenance",
        "Advantages / Comparison With Hex Nuts",
      ]
    );
  });

  it("parses Rivets despite omitting the Common Types heading", () => {
    const response = getProductByPath("service", "rivets");
    assert.ok(response);
    const product = response.data;
    assert.equal(product.id, "grid-047");
    assert.deepEqual(
      product.types.map((type) => type.name),
      [
        "Solid Rivets",
        "Blind (Pop) Rivets",
        "Tubular Rivets",
        "Semi-Tubular Rivets",
      ]
    );
    assert.deepEqual(
      product.sections.map((section) => section.heading),
      [
        "Applications",
        "Installation Tips",
        "Maintenance",
        "Advantages / Comparison With Bolts",
      ]
    );
  });

  it("maps all 50 product images, 3 hero files, and preserves exact case on disk", () => {
    const products = getProducts({ limit: 100 }).data;
    const withThumbnail = products.filter((item) => item.thumbnail !== null);
    const withFeatured = products.filter((item) => item.featuredImage !== null);
    assert.equal(withThumbnail.length, 50);
    assert.equal(withFeatured.length, 28);
    assert.equal(products.filter((item) => item.thumbnail === null).length, 0);

    const home = getPage("home");
    assert.ok(home);
    assert.equal(home.data.heroSlides.length, 3);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    assert.equal(manifest.totalAssets, 53);
    assert.equal(manifest.heroCount, 3);
    assert.equal(manifest.productCount, 50);

    const homeFiles = new Set(
      fs.readdirSync(path.join(frontendRoot, "public", "media", "home"))
    );
    const productFiles = new Set(
      fs.readdirSync(path.join(frontendRoot, "public", "media", "products"))
    );

    for (const asset of manifest.assets) {
      assert.ok(Number.isInteger(asset.width) && asset.width > 0);
      assert.ok(Number.isInteger(asset.height) && asset.height > 0);
      assert.equal(asset.caseExactMatch, true);
      const directorySet = asset.folder === "home" ? homeFiles : productFiles;
      assert.ok(
        directorySet.has(asset.fileName),
        `Exact case match missing on disk for ${asset.src}`
      );
    }

    const brandFiles = new Set(
      fs.readdirSync(path.join(frontendRoot, "public", "media", "brand"))
    );
    assert.deepEqual([...brandFiles].sort(), ["1.svg", "2.svg"]);
    assert.equal(manifest.brandAssets.length, 2);
    assert.equal(manifest.featuredCategoryAssets.length, 5);
    assert.equal(manifest.companyCollageAssets.length, 3);
    assert.equal(manifest.homeFinishAssets.length, 10);
    assert.equal(manifest.aboutAssets.length, 2);

    const aboutFiles = new Set(
      fs.readdirSync(path.join(frontendRoot, "public", "media", "about"))
    );
    assert.deepEqual(
      [...aboutFiles].sort(),
      [
        "About-us-section.webp",
        "Atul-Gosrani.webp",
        "BRIXTON-POWER-PRIVATE-LIMITED_page-0001-1024x724.webp",
        "BRIXTON-POWER-PRIVATE-LIMITED_page-0001.webp",
        "Darshan-Gosrani.webp",
        "Hemlata-Gosrani.webp",
        "Mission-e1759211475978-1024x925.webp",
        "Untitled-design-6-1024x925.webp",
      ]
    );

    const company = home.data.companyOverview;
    assert.equal(company.video.videoId, "vVoMe8oYPsw");
    assert.equal(company.counters.length, 3);
    assert.equal(company.ctaHref, "/aboutus/");

    assert.equal(home.data.benefits.items.length, 4);
    assert.equal(home.data.industries.items.length, 5);
    assert.equal(home.data.blogPreview.postSlugs.length, 3);
    assert.ok(getPosts().data.every((post) => post.cover !== null && post.publishedAt === null));

    const featured = home.data.featuredCategories;
    assert.equal(featured.eyebrow, "Shaping Metal, Driving Progress.");
    assert.equal(featured.heading, "Trusted Brass Manufacturing & Export Services");
    assert.deepEqual(
      featured.items.map((item) => item.slug),
      [
        "brass-electric-parts",
        "sanitary-parts",
        "fasteners-nuts",
        "brass-hardware-parts",
        "gas-parts",
      ]
    );
    assert.equal(featured.items[2].name, "Fasteners Nuts");
    assert.ok(
      featured.items.every((item) => item.href === `/product-category/${item.slug}/`)
    );

    const allPublicMediaFiles = listFilesRelative(
      path.join(frontendRoot, "public", "media")
    );
    assert.equal(allPublicMediaFiles.length, 83);
  });

  it("enforces prefix allowlist and exposes settings, pages, and posts without local paths", () => {
    assert.throws(() => getProductByPath("admin", "square-nuts"));
    assert.equal(getProductByPath("products", "brass-reducers")?.data.id, "grid-049");
    assert.equal(getProductByPath("service", "nonexistent"), null);

    const settings = getSettings();
    assert.equal(settings.data.brandName, "Brixton Power Pvt Ltd");
    const aboutPage = getPage("aboutus")?.data;
    assert.ok(aboutPage?.sections.length > 0);
    assert.equal(
      aboutPage.recognition.certificateImage.src,
      "/media/about/BRIXTON-POWER-PRIVATE-LIMITED_page-0001.webp"
    );
    assert.equal(aboutPage.legacy.companies.length, 5);
    assert.equal(aboutPage.benefits.items.length, 6);
    assert.equal(aboutPage.teamApproved, false);
    const contactPage = getPage("contactus")?.data;
    assert.ok(contactPage?.sections.length > 0);
    assert.equal(contactPage.mapEmbedUrl, null);
    assert.ok(getPage("blogs")?.data.sections.length > 0);
    assert.equal(getPage("unknown"), null);

    const posts = getPosts();
    assert.equal(posts.meta.total, 4);
    assert.equal(posts.data.length, 4);
    const singlePost = getPostBySlug(posts.data[0].slug);
    assert.equal(singlePost?.data.id, "post-01");
    assert.equal(singlePost?.data.publishedAt, null);

    assert.equal(ALLOWED_ARTICLE_SLUGS.size, 4);
    assert.deepEqual(getAllowedArticleSlugs().sort(), [...ALLOWED_ARTICLE_SLUGS].sort());
    for (const allowedSlug of ALLOWED_ARTICLE_SLUGS) {
      assert.ok(getPostBySlug(allowedSlug)?.data, `Allowed slug missing: ${allowedSlug}`);
    }
    for (const blockedSlug of ["aboutus", "blogs", "contactus", "products", "unknown-slug"]) {
      assert.equal(getPostBySlug(blockedSlug), null);
    }

    const serialized = JSON.stringify({
      settings,
      home: getPage("home"),
      products: getProducts({ limit: 100 }),
      posts,
    });
    assert.equal(serialized.includes("Recovered/"), false);
    assert.equal(/D:\\/i.test(serialized), false);
  });

  it("blocks preview fixture access when nodeEnv is production", () => {
    assert.throws(() => getProducts({}, { nodeEnv: "production" }));
    assert.throws(() => getSettings({ nodeEnv: "production" }));
  });

  it("writes unmatched blocks report and reconciliation CSV without auto-adding legacy routes", () => {
    const report = JSON.parse(fs.readFileSync(unmatchedReportPath, "utf8"));
    assert.equal(report.totalProducts, 50);
    assert.equal(report.populatedProducts, 44);
    assert.equal(report.missingDetailProducts, 6);
    assert.equal(report.totalUnmatchedBlocks, 0);
    assert.ok(
      report.structuralVariants.some((entry) => entry.id === "grid-047")
    );

    const csvRows = parseCsv(fs.readFileSync(reconciliationCsvPath, "utf8"));
    const nonGridRows = csvRows.filter((row) => row.record_type === "non-grid-route");
    const gridRows = csvRows.filter((row) => row.record_type === "grid-product");
    assert.equal(nonGridRows.length, 97);
    assert.equal(gridRows.length, 50);
    assert.ok(
      nonGridRows.every((row) => row.approved_status === "unapproved-not-added")
    );

    const activePaths = new Set(
      getProducts({ limit: 100 }).data.map((item) => item.legacyPath)
    );
    assert.ok(nonGridRows.every((row) => !activePaths.has(row.route_or_id)));
  });
});
