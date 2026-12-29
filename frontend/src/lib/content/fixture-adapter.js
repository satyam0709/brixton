import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ALLOWED_PRODUCT_PREFIXES = new Set(["service", "products"]);
export const ALLOWED_ARTICLE_SLUGS = new Set([
  "innovations-in-brass-manufacturing-from-foundry-to-global-markets",
  "5-reasons-to-choose-brixton-power-for-your-brass-metal-needs",
  "how-brass-components-are-revolutionizing-global-industries",
  "the-legacy-of-excellence-in-brass-and-metal-manufacturing",
]);
const MAX_PRODUCT_LIMIT = 100;
const DEFAULT_PRODUCT_LIMIT = 50;
const DEFAULT_POST_LIMIT = 9;

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const defaultFixturePath = path.join(moduleDir, "generated", "catalogue-fixture.json");

let cachedFixture = null;

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error("Fixture content adapter is server-only and cannot run in the browser.");
  }
}

function assertDevelopmentOnly(options = {}) {
  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV;
  if (nodeEnv === "production") {
    throw new Error(
      "Preview fixture adapter is disabled in production. Configure the Express API content source."
    );
  }
}

function loadFixture(options = {}) {
  assertServerOnly();
  assertDevelopmentOnly(options);

  if (options.fixturePath) {
    return JSON.parse(fs.readFileSync(options.fixturePath, "utf8"));
  }

  if (!cachedFixture) {
    cachedFixture = JSON.parse(fs.readFileSync(defaultFixturePath, "utf8"));
  }
  return cachedFixture;
}

function parsePositiveInteger(value, fallback) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`Expected a positive integer, received: ${value}`);
  }
  return parsed;
}

export function getSettings(options = {}) {
  const fixture = loadFixture(options);
  return { data: fixture.settings };
}

export function getPage(key, options = {}) {
  const fixture = loadFixture(options);
  const normalizedKey = String(key || "").trim().toLowerCase();
  const page = fixture.pages[normalizedKey];
  return page ? { data: page } : null;
}

export function getCategories(options = {}) {
  const fixture = loadFixture(options);
  return {
    data: fixture.categories,
    meta: { total: fixture.categories.length },
  };
}

export function getProducts(
  { category, page = 1, limit = DEFAULT_PRODUCT_LIMIT } = {},
  options = {}
) {
  const fixture = loadFixture(options);
  const normalizedPage = parsePositiveInteger(page, 1);
  const requestedLimit = parsePositiveInteger(limit, DEFAULT_PRODUCT_LIMIT);
  const safeLimit = Math.min(requestedLimit, MAX_PRODUCT_LIMIT);
  const categorySlug = category ? String(category).trim() : null;

  const filtered = categorySlug
    ? fixture.products.filter((product) => product.categorySlug === categorySlug)
    : fixture.products;

  const start = (normalizedPage - 1) * safeLimit;
  const items = filtered.slice(start, start + safeLimit);

  return {
    data: items,
    meta: {
      total: filtered.length,
      page: normalizedPage,
      limit: safeLimit,
      category: categorySlug,
    },
  };
}

export function getProductByPath(prefix, slug, options = {}) {
  const fixture = loadFixture(options);
  const normalizedPrefix = String(prefix || "").trim().toLowerCase();
  const normalizedSlug = String(slug || "").trim().toLowerCase();

  if (!ALLOWED_PRODUCT_PREFIXES.has(normalizedPrefix)) {
    throw new Error(`Disallowed product route prefix: ${normalizedPrefix}`);
  }
  if (!normalizedSlug) {
    return null;
  }

  const targetPath = `/${normalizedPrefix}/${normalizedSlug}/`;
  const product = fixture.products.find((item) => item.legacyPath === targetPath);
  return product ? { data: product } : null;
}

export function getPosts({ page = 1, limit = DEFAULT_POST_LIMIT } = {}, options = {}) {
  const fixture = loadFixture(options);
  const normalizedPage = parsePositiveInteger(page, 1);
  const safeLimit = Math.min(parsePositiveInteger(limit, DEFAULT_POST_LIMIT), MAX_PRODUCT_LIMIT);
  const start = (normalizedPage - 1) * safeLimit;
  const items = fixture.posts.slice(start, start + safeLimit);

  return {
    data: items,
    meta: {
      total: fixture.posts.length,
      page: normalizedPage,
      limit: safeLimit,
    },
  };
}

export function getPostBySlug(slug, options = {}) {
  const fixture = loadFixture(options);
  const normalizedSlug = String(slug || "").trim().toLowerCase();
  if (!ALLOWED_ARTICLE_SLUGS.has(normalizedSlug)) {
    return null;
  }
  const post = fixture.posts.find((item) => item.slug === normalizedSlug);
  return post ? { data: post } : null;
}

export function getAllowedArticleSlugs() {
  return [...ALLOWED_ARTICLE_SLUGS];
}
