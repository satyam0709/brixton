import * as apiAdapter from "./api-adapter.js";
import {
  ALLOWED_ARTICLE_SLUGS,
  RESERVED_ROOT_SLUGS,
  VALID_SLUG_PATTERN,
} from "./constants.js";

export { ALLOWED_ARTICLE_SLUGS, RESERVED_ROOT_SLUGS, VALID_SLUG_PATTERN };
export { ContentApiError } from "./api-adapter.js";

async function resolveAdapter(options = {}) {
  if (typeof window !== "undefined") {
    throw new Error("Content adapter is server-only and cannot run in the browser.");
  }

  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV;
  const contentSource = String(
    options.contentSource ?? process.env.CONTENT_SOURCE ?? "api"
  )
    .trim()
    .toLowerCase();

  if (nodeEnv === "production" && contentSource === "fixture") {
    throw new Error(
      "CONTENT_SOURCE=fixture is forbidden in production. Use CONTENT_SOURCE=api."
    );
  }

  if (contentSource === "api") {
    return apiAdapter;
  }

  if (process.env.NODE_ENV !== "production" && contentSource === "fixture") {
    return import("./fixture-adapter.js");
  }

  throw new Error(
    `Unsupported CONTENT_SOURCE "${contentSource}". Use "api"${
      nodeEnv === "production" ? "" : ' or "fixture"'
    }.`
  );
}

export async function getSettings(options) {
  const adapter = await resolveAdapter(options);
  return adapter.getSettings(options);
}

export async function getPage(key, options) {
  const adapter = await resolveAdapter(options);
  return adapter.getPage(key, options);
}

export async function getCategories(options) {
  const adapter = await resolveAdapter(options);
  return adapter.getCategories(options);
}

export async function getProducts(params, options) {
  const adapter = await resolveAdapter(options);
  return adapter.getProducts(params, options);
}

export async function getProductByPath(prefix, slug, options) {
  const adapter = await resolveAdapter(options);
  return adapter.getProductByPath(prefix, slug, options);
}

export async function getPosts(params, options) {
  const adapter = await resolveAdapter(options);
  return adapter.getPosts(params, options);
}

export async function getPostBySlug(slug, options) {
  const adapter = await resolveAdapter(options);
  return adapter.getPostBySlug(slug, options);
}

export async function resolveRedirect(pathname, options = {}) {
  const adapter = await resolveAdapter(options);
  if (typeof adapter.resolveRedirect === "function") {
    return adapter.resolveRedirect(pathname, options);
  }
  return null;
}

export function getAllowedArticleSlugs() {
  return [...ALLOWED_ARTICLE_SLUGS];
}
