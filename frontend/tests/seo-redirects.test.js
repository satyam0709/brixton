import assert from "node:assert/strict";
import { describe, it } from "node:test";
import nextConfig from "../next.config.mjs";
import { RESERVED_ROOT_SLUGS } from "../src/lib/content/constants.js";
import { DISALLOWED_CRAWLER_PREFIXES } from "../src/lib/seo/constants.js";
import {
  buildCanonicalPath,
  buildPageMetadata,
  buildSitemapEntries,
  resolveSiteUrl,
} from "../src/lib/seo/metadata.js";

describe("SEO metadata and canonical helpers", () => {
  it("resolves valid SITE_URL and falls back safely for invalid values", () => {
    assert.equal(resolveSiteUrl({ SITE_URL: "https://brixtonpower.in/" }), "https://brixtonpower.in");
    assert.equal(resolveSiteUrl({ SITE_URL: "http://localhost:3000///" }), "http://localhost:3000");
    assert.equal(resolveSiteUrl({ SITE_URL: "javascript:alert(1)" }), "http://localhost:3000");
    assert.equal(resolveSiteUrl({}), "http://localhost:3000");
  });

  it("normalizes canonical paths with leading and trailing slashes", () => {
    assert.equal(buildCanonicalPath("/"), "/");
    assert.equal(buildCanonicalPath("/aboutus"), "/aboutus/");
    assert.equal(buildCanonicalPath("products/brass-reducers"), "/products/brass-reducers/");
    assert.equal(buildCanonicalPath("/products/?category=bolts#top"), "/products/");
    assert.equal(buildCanonicalPath("//service//square-nuts"), "/service/square-nuts/");
  });

  it("builds page metadata with canonical and Open Graph fields preferring approved SEO", () => {
    const prev = process.env.SITE_URL;
    process.env.SITE_URL = "https://brixtonpower.in";
    try {
      const meta = buildPageMetadata({
        title: "Fallback Title",
        description: "Fallback Description",
        pathname: "/service/square-nuts",
        seo: { title: "Square Nuts | Approved", description: "Approved desc" },
      });
      assert.equal(meta.title, "Square Nuts | Approved");
      assert.equal(meta.description, "Approved desc");
      assert.equal(meta.alternates.canonical, "https://brixtonpower.in/service/square-nuts/");
      assert.equal(meta.openGraph.url, "https://brixtonpower.in/service/square-nuts/");
      assert.equal(meta.openGraph.type, "website");
    } finally {
      if (prev === undefined) {
        delete process.env.SITE_URL;
      } else {
        process.env.SITE_URL = prev;
      }
    }
  });
});

describe("Sitemap filtering for approved public content only", () => {
  it("returns empty array when no records are published", () => {
    const entries = buildSitemapEntries(
      {
        pages: {
          home: { status: "draft" },
          aboutus: { status: "draft" },
          blogs: { status: "draft" },
          contactus: { status: "draft" },
        },
        categories: [{ slug: "bolts", productCount: 10, status: "draft" }],
        products: [{ legacyPath: "/service/eye-bolts/", status: "draft" }],
        posts: [{ slug: "sample-post", status: "draft" }],
      },
      { SITE_URL: "https://brixtonpower.in" }
    );
    assert.deepEqual(entries, []);
  });

  it("includes only published public indexable routes and active pagination", () => {
    const entries = buildSitemapEntries(
      {
        pages: {
          home: { status: "published" },
          aboutus: { status: "published" },
          blogs: { status: "published" },
          contactus: { status: "published" },
        },
        categories: [
          {
            slug: "brass-hardware-parts",
            legacyPath: "/product-category/brass-hardware-parts/",
            productCount: 14,
            status: "published",
          },
          {
            slug: "bolts",
            legacyPath: "/product-category/bolts/",
            productCount: 10,
            status: "published",
          },
          {
            slug: "draft-category",
            legacyPath: "/product-category/draft-category/",
            productCount: 25,
            status: "draft",
          },
        ],
        products: [
          { legacyPath: "/service/square-nuts/", status: "published" },
          { legacyPath: "/products/brass-reducers/", status: "published" },
          { legacyPath: "/service/draft-part/", status: "draft" },
          { legacyPath: "/admin/secret/", status: "published" },
        ],
        posts: [
          {
            slug: "approved-post",
            legacyPath: "/approved-post/",
            publishedAt: "2026-12-20T00:00:00.000Z",
            status: "published",
          },
          {
            slug: "draft-post",
            legacyPath: "/draft-post/",
            publishedAt: null,
            status: "draft",
          },
        ],
      },
      { SITE_URL: "https://brixtonpower.in" }
    );

    const urls = entries.map((entry) => entry.url);
    assert.deepEqual(urls, [
      "https://brixtonpower.in/",
      "https://brixtonpower.in/aboutus/",
      "https://brixtonpower.in/products/",
      "https://brixtonpower.in/blogs/",
      "https://brixtonpower.in/contactus/",
      "https://brixtonpower.in/product-category/brass-hardware-parts/",
      "https://brixtonpower.in/product-category/brass-hardware-parts/page/2/",
      "https://brixtonpower.in/product-category/bolts/",
      "https://brixtonpower.in/service/square-nuts/",
      "https://brixtonpower.in/products/brass-reducers/",
      "https://brixtonpower.in/approved-post/",
    ]);
    for (const prefix of DISALLOWED_CRAWLER_PREFIXES) {
      assert.equal(
        urls.some((url) => new URL(url).pathname.startsWith(`${prefix}/`)),
        false
      );
    }
  });
});

describe("Verified legacy redirects and reserved slugs", () => {
  it("redirects only verified /about and /blog paths without loops or home redirects", async () => {
    const rules = await nextConfig.redirects();
    assert.ok(Array.isArray(rules));
    assert.equal(rules.length, 6);

    const sources = new Set(rules.map((rule) => rule.source));
    for (const rule of rules) {
      assert.equal(rule.permanent, true);
      assert.notEqual(rule.destination, "/");
      assert.equal(sources.has(rule.destination), false);
    }

    assert.ok(rules.some((rule) => rule.source === "/about/" && rule.destination === "/aboutus/"));
    assert.ok(rules.some((rule) => rule.source === "/blog/" && rule.destination === "/blogs/"));
    assert.ok(
      rules.some(
        (rule) =>
          rule.source === "/product-category/engineering-parts/" &&
          rule.destination === "/product-category/enginerring-parts/"
      )
    );
    assert.equal(RESERVED_ROOT_SLUGS.has("about"), true);
    assert.equal(RESERVED_ROOT_SLUGS.has("blog"), true);
  });
});
