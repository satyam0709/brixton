import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { after, describe, it } from "node:test";
import { createApp } from "../../src/app.js";
import {
  DEFAULT_APPROVED_TARGET,
  DEFAULT_MEDIA_ROOT,
  DEFAULT_PREVIEW_TARGET,
  DEFAULT_SOURCE_PATH,
  runCatalogueImport,
} from "../../src/modules/catalogue/importer.js";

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

function buildMixedDataset() {
  const products = [];
  for (let index = 1; index <= 13; index += 1) {
    const pad = String(index).padStart(3, "0");
    const categorySlug =
      index <= 5 ? "bolts" : index <= 9 ? "fasteners-nuts" : "gas-parts";
    products.push({
      id: `pub-${pad}`,
      slug: `item-${pad}`,
      legacyPath: `/service/item-${pad}/`,
      categorySlug,
      name: `Zeta Part ${String(14 - index).padStart(2, "0")}`,
      sortOrder: index,
      thumbnail: null,
      featuredImage: null,
      overview: `Detailed overview for item ${pad}.`,
      types: [{ name: `Type ${pad}`, description: "Standard variant", image: null }],
      sections: [{ heading: "Applications", items: ["Industrial use"] }],
      provisionalName: false,
      detailStatus: "Present",
      imageStatus: "Missing",
      status: "published",
      approved: true,
      approvalFlags: [],
      sourceBlocks: [{ tag: "p", text: "Internal source block" }],
      seo: { title: `Item ${pad}` },
    });
  }

  products.push(
    {
      id: "pub-service-bush",
      slug: "precision-bush",
      legacyPath: "/service/precision-bush/",
      categorySlug: "bolts",
      name: "Precision Bush (Service)",
      sortOrder: 14,
      thumbnail: null,
      featuredImage: null,
      overview: "Service prefix overview.",
      types: [{ name: "Service Bush", description: "Service variant", image: null }],
      sections: [{ heading: "Applications", items: ["Service line"] }],
      provisionalName: false,
      detailStatus: "Present",
      imageStatus: "Missing",
      status: "published",
      approved: true,
      approvalFlags: [],
      seo: { title: "Precision Bush Service" },
    },
    {
      id: "pub-products-bush",
      slug: "precision-bush",
      legacyPath: "/products/precision-bush/",
      categorySlug: "gas-parts",
      name: "Precision Bush (Products)",
      sortOrder: 15,
      thumbnail: null,
      featuredImage: null,
      overview: "Products prefix overview.",
      types: [{ name: "Products Bush", description: "Products variant", image: null }],
      sections: [{ heading: "Applications", items: ["Gas line"] }],
      provisionalName: false,
      detailStatus: "Present",
      imageStatus: "Missing",
      status: "published",
      approved: true,
      approvalFlags: [],
      seo: { title: "Precision Bush Products" },
    },
    {
      id: "draft-001",
      slug: "draft-bolt",
      legacyPath: "/service/draft-bolt/",
      categorySlug: "bolts",
      name: "Draft Bolt",
      sortOrder: 16,
      thumbnail: null,
      featuredImage: null,
      overview: "Must remain hidden.",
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
    {
      id: "draft-002",
      slug: "part-in-draft-cat",
      legacyPath: "/service/part-in-draft-cat/",
      categorySlug: "draft-cat",
      name: "Part In Draft Category",
      sortOrder: 17,
      thumbnail: null,
      featuredImage: null,
      overview: "Hidden because category is draft.",
      types: [],
      sections: [],
      provisionalName: false,
      detailStatus: "Present",
      imageStatus: "Missing",
      status: "published",
      approved: true,
      approvalFlags: [],
      seo: {},
    },
    {
      id: "unapproved-001",
      slug: "unapproved-bolt",
      legacyPath: "/service/unapproved-bolt/",
      categorySlug: "bolts",
      name: "Unapproved Bolt",
      sortOrder: 18,
      thumbnail: null,
      featuredImage: null,
      overview: "Hidden because approved is false.",
      types: [],
      sections: [],
      provisionalName: false,
      detailStatus: "Present",
      imageStatus: "Missing",
      status: "published",
      approved: false,
      approvalFlags: ["unapproved-draft"],
      seo: {},
    }
  );

  return {
    schemaVersion: 1,
    datasetStage: "approved",
    updatedAt: "2026-12-28T00:00:00.000Z",
    settings: {
      brandName: "Brixton Power Pvt Ltd",
      logos: { light: null, dark: null },
      homeHeaderMode: "minimal",
      contact: {
        email: "info@brixtonpower.in",
        emailHref: "mailto:info@brixtonpower.in",
        phone: "+91 98989 67165",
        phoneHref: "tel:+919898967165",
        address: "Jamnagar, India",
        whatsappNumber: "+919898967165",
        whatsappHref: "https://wa.me/919898967165",
      },
      socials: [{ id: "linkedin", label: "LinkedIn", href: null }],
      navigation: [{ label: "Home", href: "/" }],
      footer: {
        brandName: "Brixton Power Pvt Ltd",
        aboutText: "Precision brass components.",
        quickLinks: [{ label: "Home", href: "/" }],
        links: [{ label: "About Us", href: "/aboutus/" }],
        categoryOrder: ["bolts", "fasteners-nuts", "gas-parts"],
        copyright: "© 2026 Brixton Power Pvt Ltd.",
        contactStrip: {
          heading: "Contact",
          ctaLabel: "Contact us",
          ctaHref: "/contactus/",
        },
      },
      status: "published",
      approved: true,
      approvalFlags: [],
      internalSecret: "do-not-leak",
    },
    pages: {
      home: {
        key: "home",
        title: "Home",
        heroSlides: [],
        sections: [],
        seo: { title: "Home" },
        status: "published",
        approved: true,
        approvalFlags: [],
        internalNote: "strip-me",
      },
      aboutus: {
        key: "aboutus",
        title: "About Us",
        teamApproved: false,
        sections: [],
        seo: { title: "About" },
        status: "published",
        approved: true,
        approvalFlags: [],
      },
      contactus: {
        key: "contactus",
        title: "Contact Us",
        eyebrow: "Contact",
        heading: "Reach us",
        mapEmbedUrl: null,
        sections: [],
        seo: { title: "Contact" },
        status: "published",
        approved: true,
        approvalFlags: [],
      },
      blogs: {
        key: "blogs",
        title: "Blogs",
        eyebrow: "Insights",
        heading: "Draft Blogs Page",
        sections: [],
        seo: { title: "Blogs" },
        status: "draft",
        approved: false,
        approvalFlags: ["unapproved-draft"],
      },
    },
    categories: [
      {
        id: "cat-bolts",
        name: "Bolts",
        slug: "bolts",
        legacyPath: "/product-category/bolts/",
        sortOrder: 1,
        image: null,
        productCount: 99,
        status: "published",
        approved: true,
        approvalFlags: [],
      },
      {
        id: "cat-fasteners-nuts",
        name: "Fasteners Nuts",
        slug: "fasteners-nuts",
        legacyPath: "/product-category/fasteners-nuts/",
        sortOrder: 2,
        image: null,
        productCount: 0,
        status: "published",
        approved: true,
        approvalFlags: [],
      },
      {
        id: "cat-gas-parts",
        name: "Gas Parts",
        slug: "gas-parts",
        legacyPath: "/product-category/gas-parts/",
        sortOrder: 3,
        image: null,
        productCount: 0,
        status: "published",
        approved: true,
        approvalFlags: [],
      },
      {
        id: "cat-draft",
        name: "Draft Category",
        slug: "draft-cat",
        legacyPath: "/product-category/draft-cat/",
        sortOrder: 4,
        image: null,
        productCount: 1,
        status: "draft",
        approved: false,
        approvalFlags: ["unapproved-draft"],
      },
    ],
    products,
    posts: [
      {
        id: "post-01",
        title: "September Article",
        slug: "september-article",
        legacyPath: "/september-article/",
        cover: null,
        excerpt: "Sept excerpt.",
        bodyBlocks: [{ tag: "p", text: "Sept full body." }],
        publishedAt: "2025-09-10T00:00:00.000Z",
        status: "published",
        approved: true,
        approvalFlags: [],
      },
      {
        id: "post-02",
        title: "November Article",
        slug: "november-article",
        legacyPath: "/november-article/",
        cover: null,
        excerpt: "Nov excerpt.",
        bodyBlocks: [{ tag: "p", text: "Nov full body." }],
        publishedAt: "2025-11-20T00:00:00.000Z",
        status: "published",
        approved: true,
        approvalFlags: [],
      },
      {
        id: "post-03",
        title: "October Article",
        slug: "october-article",
        legacyPath: "/october-article/",
        cover: null,
        excerpt: "Oct excerpt.",
        bodyBlocks: [{ tag: "p", text: "Oct full body." }],
        publishedAt: "2025-10-05T00:00:00.000Z",
        status: "published",
        approved: true,
        approvalFlags: [],
      },
      {
        id: "post-draft",
        title: "Draft Article",
        slug: "draft-article",
        legacyPath: "/draft-article/",
        cover: null,
        excerpt: "Hidden draft.",
        bodyBlocks: [{ tag: "p", text: "Should never leak." }],
        publishedAt: "2025-12-01T00:00:00.000Z",
        status: "draft",
        approved: false,
        approvalFlags: ["unapproved-draft"],
      },
    ],
    team: [
      {
        id: "team-01",
        slug: "atul-gosrani-2",
        legacyPath: "/team/atul-gosrani-2/",
        name: "Atul Gosrani",
        status: "published",
        approved: true,
      },
    ],
  };
}

function createStubStore(dataset, stage = "approved") {
  return {
    catalogueFile: "stub",
    requiresApproved: stage === "approved",
    checkReadiness() {
      return { ready: true, status: "up", stage };
    },
    getSnapshot() {
      return dataset;
    },
  };
}

after(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe("public content read endpoints", () => {
  it("serves published allowlisted records, hides drafts/unapproved, sorts, paginates, and resolves identical slugs across prefixes", async () => {
    const dataset = buildMixedDataset();
    const app = createApp({
      nodeEnv: "production",
      allowPreviewContent: false,
      catalogueStore: createStubStore(dataset, "approved"),
    });

    await withServer(app, async (baseUrl) => {
      const settingsRes = await fetch(`${baseUrl}/api/v1/settings`, {
        headers: { "x-request-id": "req-settings-123" },
      });
      assert.equal(settingsRes.status, 200);
      assert.equal(settingsRes.headers.get("x-request-id"), "req-settings-123");
      const settingsBody = await settingsRes.json();
      assert.equal(settingsBody.data.brandName, "Brixton Power Pvt Ltd");
      assert.equal("approved" in settingsBody.data, false);
      assert.equal("approvalFlags" in settingsBody.data, false);
      assert.equal("internalSecret" in settingsBody.data, false);

      const homeRes = await fetch(`${baseUrl}/api/v1/pages/home`);
      assert.equal(homeRes.status, 200);
      assert.ok(homeRes.headers.get("x-request-id"));
      const homeBody = await homeRes.json();
      assert.equal("internalNote" in homeBody.data, false);
      assert.equal("approved" in homeBody.data, false);

      const categoriesRes = await fetch(`${baseUrl}/api/v1/categories`);
      assert.equal(categoriesRes.status, 200);
      const categoriesBody = await categoriesRes.json();
      assert.equal(categoriesBody.meta.total, 3);
      assert.deepEqual(
        categoriesBody.data.map((item) => ({ slug: item.slug, count: item.productCount })),
        [
          { slug: "bolts", count: 6 },
          { slug: "fasteners-nuts", count: 4 },
          { slug: "gas-parts", count: 5 },
        ]
      );
      assert.ok(categoriesBody.data.every((item) => !("approved" in item)));

      const p1 = await (await fetch(`${baseUrl}/api/v1/products?page=1&limit=6`)).json();
      const p2 = await (await fetch(`${baseUrl}/api/v1/products?page=2&limit=6`)).json();
      const p3 = await (await fetch(`${baseUrl}/api/v1/products?page=3&limit=6`)).json();
      const p4 = await (await fetch(`${baseUrl}/api/v1/products?page=4&limit=6`)).json();
      assert.equal(p1.meta.total, 15);
      assert.equal(p1.data.length, 6);
      assert.equal(p2.data.length, 6);
      assert.equal(p3.data.length, 3);
      assert.equal(p4.data.length, 0);

      for (const item of p1.data) {
        assert.equal("overview" in item, false);
        assert.equal("types" in item, false);
        assert.equal("sections" in item, false);
        assert.equal("sourceBlocks" in item, false);
        assert.equal("approved" in item, false);
        assert.equal("approvalFlags" in item, false);
      }

      const capped = await (await fetch(`${baseUrl}/api/v1/products?limit=250`)).json();
      assert.equal(capped.meta.limit, 100);
      assert.equal(capped.data.length, 15);

      const sortedByName = await (
        await fetch(`${baseUrl}/api/v1/products?sort=name&limit=100`)
      ).json();
      const names = sortedByName.data.map((item) => item.name);
      assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, "en")));

      const serviceBush = await fetch(
        `${baseUrl}/api/v1/products/service/precision-bush`
      );
      const productsBush = await fetch(
        `${baseUrl}/api/v1/products/products/precision-bush`
      );
      assert.equal(serviceBush.status, 200);
      assert.equal(productsBush.status, 200);
      const serviceBody = await serviceBush.json();
      const productsBody = await productsBush.json();
      assert.equal(serviceBody.data.id, "pub-service-bush");
      assert.equal(serviceBody.data.legacyPath, "/service/precision-bush/");
      assert.equal(productsBody.data.id, "pub-products-bush");
      assert.equal(productsBody.data.legacyPath, "/products/precision-bush/");
      assert.ok(Array.isArray(serviceBody.data.types));
      assert.ok(Array.isArray(serviceBody.data.sections));
      assert.equal("sourceBlocks" in serviceBody.data, false);
      assert.equal("approved" in serviceBody.data, false);

      const postsNewest = await (await fetch(`${baseUrl}/api/v1/posts`)).json();
      assert.equal(postsNewest.meta.total, 3);
      assert.deepEqual(
        postsNewest.data.map((item) => item.id),
        ["post-02", "post-03", "post-01"]
      );
      assert.ok(postsNewest.data.every((item) => !("bodyBlocks" in item)));
      assert.ok(postsNewest.data.every((item) => !("approved" in item)));

      const postsOldest = await (
        await fetch(`${baseUrl}/api/v1/posts?sort=oldest`)
      ).json();
      assert.deepEqual(
        postsOldest.data.map((item) => item.id),
        ["post-01", "post-03", "post-02"]
      );

      const singlePost = await fetch(`${baseUrl}/api/v1/posts/november-article`);
      assert.equal(singlePost.status, 200);
      const singlePostBody = await singlePost.json();
      assert.equal(singlePostBody.data.bodyBlocks.length, 1);

      const blockedPaths = [
        "/api/v1/products/service/draft-bolt",
        "/api/v1/products/service/unapproved-bolt",
        "/api/v1/products/service/part-in-draft-cat",
        "/api/v1/posts/draft-article",
        "/api/v1/pages/blogs",
        "/api/v1/team/atul-gosrani-2",
        "/api/v1/posts/aboutus",
      ];
      for (const blockedPath of blockedPaths) {
        const res = await fetch(`${baseUrl}${blockedPath}`);
        assert.equal(res.status, 404, `expected 404 for ${blockedPath}`);
        const errBody = await res.json();
        assert.equal(errBody.error.code, "NOT_FOUND");
        assert.ok(errBody.error.requestId);
      }

      const draftCatList = await (
        await fetch(`${baseUrl}/api/v1/products?category=draft-cat`)
      ).json();
      assert.equal(draftCatList.meta.total, 0);
      assert.deepEqual(draftCatList.data, []);
    });
  });

  it("validates query params, sort, pagination bounds, prefix, slug, and malformed URLs", async () => {
    const app = createApp({
      nodeEnv: "production",
      allowPreviewContent: false,
      catalogueStore: createStubStore(buildMixedDataset(), "approved"),
    });

    await withServer(app, async (baseUrl) => {
      const invalidCases = [
        "/api/v1/products?foo=bar",
        "/api/v1/posts?foo=bar",
        "/api/v1/categories?foo=bar",
        "/api/v1/settings?foo=bar",
        "/api/v1/products?page=0",
        "/api/v1/products?page=-2",
        "/api/v1/products?page=abc",
        "/api/v1/products?page=10001",
        "/api/v1/products?page=1&page=2",
        "/api/v1/products?limit=0",
        "/api/v1/products?limit=-1",
        "/api/v1/products?limit=abc",
        "/api/v1/products?limit=",
        "/api/v1/products?category=UPPER_BAD!",
        "/api/v1/products?category=../bolts",
        "/api/v1/products?sort=price",
        "/api/v1/posts?sort=popular",
        "/api/v1/products/admin/item-001",
        "/api/v1/products/service/BAD_SLUG!",
        "/api/v1/posts/BAD_SLUG!",
        "/api/v1/pages/BAD_KEY!",
        "/api/v1/team/BAD_SLUG!",
      ];

      for (const targetPath of invalidCases) {
        const response = await fetch(`${baseUrl}${targetPath}`);
        assert.equal(response.status, 422, `expected 422 for ${targetPath}`);
        const body = await response.json();
        assert.equal(body.error.code, "VALIDATION_ERROR");
        assert.ok(Array.isArray(body.error.fields) && body.error.fields.length > 0);
        assert.ok(body.error.requestId);
      }

      const malformedRes = await fetch(`${baseUrl}/api/v1/posts/%E0%A4%A`);
      assert.equal(malformedRes.status, 400);
      const malformedBody = await malformedRes.json();
      assert.equal(malformedBody.error.code, "MALFORMED_REQUEST");
      assert.ok(malformedBody.error.requestId);
    });
  });

  it("returns 404 consistently for missing resources and empty approved catalogue", async () => {
    const app = createApp({
      nodeEnv: "production",
      allowPreviewContent: false,
      catalogueFile: DEFAULT_APPROVED_TARGET,
    });

    await withServer(app, async (baseUrl) => {
      for (const missingPath of [
        "/api/v1/settings",
        "/api/v1/pages/privacy",
        "/api/v1/products/service/nonexistent",
        "/api/v1/products/products/square-nuts",
        "/api/v1/posts/nonexistent",
        "/api/v1/team/atul-gosrani-2",
      ]) {
        const response = await fetch(`${baseUrl}${missingPath}`);
        assert.equal(response.status, 404, `expected 404 for ${missingPath}`);
        const body = await response.json();
        assert.equal(body.error.code, "NOT_FOUND");
        assert.ok(body.error.requestId);
      }
    });
  });

  it("returns 503 SERVICE_UNAVAILABLE without leaking stack traces or paths on dependency outage", async () => {
    const tempDir = makeTempDir("brixton-outage-");
    const missingFile = path.join(tempDir, "missing.json");
    const corruptFile = path.join(tempDir, "corrupt.json");
    fs.writeFileSync(corruptFile, "{invalid-json", "utf8");
    const previewFile = path.join(tempDir, "preview.json");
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

    for (const badFile of [missingFile, corruptFile, previewFile]) {
      const app = createApp({
        nodeEnv: "production",
        allowPreviewContent: false,
        catalogueFile: badFile,
      });

      await withServer(app, async (baseUrl) => {
        for (const endpoint of [
          "/api/v1/settings",
          "/api/v1/pages/home",
          "/api/v1/categories",
          "/api/v1/products",
          "/api/v1/posts",
        ]) {
          const response = await fetch(`${baseUrl}${endpoint}`);
          assert.equal(response.status, 503, `expected 503 for ${endpoint}`);
          const text = await response.text();
          const body = JSON.parse(text);
          assert.equal(body.error.code, "SERVICE_UNAVAILABLE");
          assert.ok(body.error.requestId);
          assert.equal(text.includes(tempDir), false);
          assert.equal(text.includes("stack"), false);
        }
      });
    }
  });

  it("matches frontend fixture-adapter.js contract shapes exactly in preview mode with Cache-Control: no-store", async () => {
    if (!fs.existsSync(DEFAULT_PREVIEW_TARGET)) {
      const seedResult = runCatalogueImport({
        sourcePath: DEFAULT_SOURCE_PATH,
        targetFile: DEFAULT_PREVIEW_TARGET,
        stage: "preview",
        apply: true,
        mediaRoot: DEFAULT_MEDIA_ROOT,
      });
      assert.equal(seedResult.ok, true);
    }

    const fixtureAdapterPath = path.resolve(
      DEFAULT_MEDIA_ROOT,
      "..",
      "..",
      "src",
      "lib",
      "content",
      "fixture-adapter.js"
    );
    const fixtureAdapter = await import(pathToFileURL(fixtureAdapterPath).href);

    const app = createApp({
      nodeEnv: "test",
      allowPreviewContent: true,
      catalogueFile: DEFAULT_PREVIEW_TARGET,
    });

    await withServer(app, async (baseUrl) => {
      const settingsRes = await fetch(`${baseUrl}/api/v1/settings`);
      assert.equal(settingsRes.status, 200);
      assert.equal(settingsRes.headers.get("cache-control"), "no-store");
      assert.deepEqual(await settingsRes.json(), fixtureAdapter.getSettings());

      for (const pageKey of ["home", "aboutus", "contactus", "blogs"]) {
        const pageRes = await fetch(`${baseUrl}/api/v1/pages/${pageKey}`);
        assert.equal(pageRes.status, 200);
        assert.deepEqual(await pageRes.json(), fixtureAdapter.getPage(pageKey));
      }

      const categoriesRes = await fetch(`${baseUrl}/api/v1/categories`);
      assert.equal(categoriesRes.status, 200);
      const apiCategories = await categoriesRes.json();
      assert.deepEqual(apiCategories, fixtureAdapter.getCategories());

      const productsRes = await fetch(`${baseUrl}/api/v1/products`);
      assert.equal(productsRes.status, 200);
      const apiProducts = await productsRes.json();
      const expectedProducts = fixtureAdapter.getProducts();
      assert.deepEqual(apiProducts.meta, expectedProducts.meta);
      assert.equal(apiProducts.data.length, 50);
      assert.deepEqual(
        apiProducts.data,
        expectedProducts.data.map((item) => {
          const summary = { ...item };
          delete summary.overview;
          delete summary.types;
          delete summary.sections;
          return summary;
        })
      );

      let categorySum = 0;
      for (const category of apiCategories.data) {
        const filteredRes = await fetch(
          `${baseUrl}/api/v1/products?category=${category.slug}&limit=100`
        );
        const filteredBody = await filteredRes.json();
        assert.equal(filteredBody.meta.total, category.productCount);
        categorySum += filteredBody.meta.total;
      }
      assert.equal(categorySum, 50);

      for (const [prefix, slug] of [
        ["service", "square-nuts"],
        ["products", "brass-reducers"],
      ]) {
        const detailRes = await fetch(`${baseUrl}/api/v1/products/${prefix}/${slug}`);
        assert.equal(detailRes.status, 200);
        assert.deepEqual(
          await detailRes.json(),
          fixtureAdapter.getProductByPath(prefix, slug)
        );
      }

      const postsRes = await fetch(`${baseUrl}/api/v1/posts`);
      assert.equal(postsRes.status, 200);
      const apiPosts = await postsRes.json();
      const expectedPosts = fixtureAdapter.getPosts();
      assert.deepEqual(apiPosts.meta, expectedPosts.meta);
      assert.equal(apiPosts.data.length, 4);
      assert.deepEqual(
        apiPosts.data,
        expectedPosts.data.map((item) => {
          const summary = { ...item };
          delete summary.bodyBlocks;
          return summary;
        })
      );

      for (const slug of fixtureAdapter.getAllowedArticleSlugs()) {
        const postRes = await fetch(`${baseUrl}/api/v1/posts/${slug}`);
        assert.equal(postRes.status, 200);
        assert.deepEqual(await postRes.json(), fixtureAdapter.getPostBySlug(slug));
      }
    });
  });
});
