import {
  ALLOWED_ARTICLE_SLUGS,
  ALLOWED_PRODUCT_PREFIXES,
  DEFAULT_API_TIMEOUT_MS,
  DEFAULT_POST_LIMIT,
  DEFAULT_PRODUCT_LIMIT,
  MAX_API_TIMEOUT_MS,
  MAX_PRODUCT_LIMIT,
  MIN_API_TIMEOUT_MS,
  RESERVED_ROOT_SLUGS,
  VALID_SLUG_PATTERN,
} from "./constants.js";

export class ContentApiError extends Error {
  constructor({ code, message, statusCode = 503, requestId = null, cause = undefined }) {
    super(message, cause ? { cause } : undefined);
    this.name = "ContentApiError";
    this.code = code;
    this.statusCode = statusCode;
    this.requestId = requestId;
  }
}

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error("API content adapter is server-only and cannot run in the browser.");
  }
}

function parsePositiveInteger(value, fallback) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new ContentApiError({
      code: "INVALID_QUERY",
      message: `Expected a positive integer, received: ${value}`,
      statusCode: 400,
    });
  }
  return parsed;
}

export function resolveApiConfig(options = {}) {
  const rawBaseUrl = String(
    options.apiBaseUrl ?? process.env.API_INTERNAL_URL ?? "http://localhost:5000/api/v1"
  ).trim();

  let parsedUrl;
  try {
    parsedUrl = new URL(rawBaseUrl);
  } catch (error) {
    throw new ContentApiError({
      code: "INVALID_API_CONFIG",
      message: "API_INTERNAL_URL must be a valid absolute http(s) URL.",
      statusCode: 500,
      cause: error,
    });
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new ContentApiError({
      code: "INVALID_API_CONFIG",
      message: "API_INTERNAL_URL must use http or https.",
      statusCode: 500,
    });
  }

  const baseUrl = rawBaseUrl.replace(/\/+$/, "");

  const rawTimeout = options.timeoutMs ?? process.env.API_TIMEOUT_MS;
  let timeoutMs = DEFAULT_API_TIMEOUT_MS;
  if (rawTimeout !== undefined && rawTimeout !== null && String(rawTimeout).trim() !== "") {
    const parsedTimeout = Number(rawTimeout);
    if (!Number.isInteger(parsedTimeout) || parsedTimeout < 1) {
      throw new ContentApiError({
        code: "INVALID_API_CONFIG",
        message: "API_TIMEOUT_MS must be a positive integer.",
        statusCode: 500,
      });
    }
    timeoutMs = Math.min(Math.max(parsedTimeout, MIN_API_TIMEOUT_MS), MAX_API_TIMEOUT_MS);
  }

  return { baseUrl, timeoutMs };
}

async function fetchApiJson(endpointPath, options = {}, { allowNotFound = false } = {}) {
  assertServerOnly();
  const { baseUrl, timeoutMs } = resolveApiConfig(options);
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;

  if (typeof fetchImpl !== "function") {
    throw new ContentApiError({
      code: "API_UNAVAILABLE",
      message: "Fetch implementation is not available.",
      statusCode: 503,
    });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  let response;
  try {
    response = await fetchImpl(`${baseUrl}${endpointPath}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new ContentApiError({
        code: "API_TIMEOUT",
        message: "Content service timed out while loading this page.",
        statusCode: 504,
        cause: error,
      });
    }
    throw new ContentApiError({
      code: "API_UNAVAILABLE",
      message: "Content service is currently unavailable.",
      statusCode: 503,
      cause: error,
    });
  } finally {
    clearTimeout(timer);
  }

  const headerRequestId = response.headers?.get?.("x-request-id") || null;

  if (allowNotFound && response.status === 404) {
    return null;
  }

  const rawText = await response.text();
  let payload = null;
  if (rawText) {
    try {
      payload = JSON.parse(rawText);
    } catch (error) {
      throw new ContentApiError({
        code: "API_INVALID_RESPONSE",
        message: "Content service returned an invalid response.",
        statusCode: response.ok ? 502 : response.status >= 500 ? 503 : response.status,
        requestId: headerRequestId,
        cause: error,
      });
    }
  }

  if (!response.ok) {
    const errorBody = payload?.error || {};
    const statusCode = response.status >= 500 ? 503 : response.status;
    throw new ContentApiError({
      code:
        typeof errorBody.code === "string" && errorBody.code
          ? errorBody.code
          : response.status >= 500
            ? "API_UNAVAILABLE"
            : "API_REQUEST_FAILED",
      message:
        typeof errorBody.message === "string" && errorBody.message
          ? errorBody.message
          : "Unable to load content from the service.",
      statusCode,
      requestId: errorBody.requestId || headerRequestId,
    });
  }

  if (!payload || typeof payload !== "object" || !("data" in payload)) {
    throw new ContentApiError({
      code: "API_INVALID_RESPONSE",
      message: "Content service returned an unexpected payload shape.",
      statusCode: 502,
      requestId: headerRequestId,
    });
  }

  return payload;
}

export async function getSettings(options = {}) {
  return fetchApiJson("/settings", options, { allowNotFound: true });
}

export async function getPage(key, options = {}) {
  const normalizedKey = String(key || "").trim().toLowerCase();
  if (!normalizedKey) {
    return null;
  }
  return fetchApiJson(`/pages/${encodeURIComponent(normalizedKey)}`, options, {
    allowNotFound: true,
  });
}

export async function getCategories(options = {}) {
  return fetchApiJson("/categories", options, { allowNotFound: false });
}

export async function getProducts(
  { category, page = 1, limit = DEFAULT_PRODUCT_LIMIT } = {},
  options = {}
) {
  const normalizedPage = parsePositiveInteger(page, 1);
  const requestedLimit = parsePositiveInteger(limit, DEFAULT_PRODUCT_LIMIT);
  const safeLimit = Math.min(requestedLimit, MAX_PRODUCT_LIMIT);
  const query = new URLSearchParams({
    page: String(normalizedPage),
    limit: String(safeLimit),
  });
  const categorySlug = category ? String(category).trim().toLowerCase() : "";
  if (categorySlug) {
    query.set("category", categorySlug);
  }
  return fetchApiJson(`/products?${query.toString()}`, options, {
    allowNotFound: false,
  });
}

export async function getProductByPath(prefix, slug, options = {}) {
  const normalizedPrefix = String(prefix || "").trim().toLowerCase();
  const normalizedSlug = String(slug || "").trim().toLowerCase();

  if (!ALLOWED_PRODUCT_PREFIXES.has(normalizedPrefix)) {
    throw new ContentApiError({
      code: "INVALID_PRODUCT_PREFIX",
      message: `Disallowed product route prefix: ${normalizedPrefix}`,
      statusCode: 400,
    });
  }
  if (!normalizedSlug) {
    return null;
  }

  return fetchApiJson(
    `/products/${encodeURIComponent(normalizedPrefix)}/${encodeURIComponent(normalizedSlug)}`,
    options,
    { allowNotFound: true }
  );
}

export async function getPosts({ page = 1, limit = DEFAULT_POST_LIMIT } = {}, options = {}) {
  const normalizedPage = parsePositiveInteger(page, 1);
  const safeLimit = Math.min(parsePositiveInteger(limit, DEFAULT_POST_LIMIT), MAX_PRODUCT_LIMIT);
  const query = new URLSearchParams({
    page: String(normalizedPage),
    limit: String(safeLimit),
  });
  return fetchApiJson(`/posts?${query.toString()}`, options, {
    allowNotFound: false,
  });
}

export async function getPostBySlug(slug, options = {}) {
  const normalizedSlug = String(slug || "").trim().toLowerCase();
  if (
    !normalizedSlug ||
    RESERVED_ROOT_SLUGS.has(normalizedSlug) ||
    !VALID_SLUG_PATTERN.test(normalizedSlug)
  ) {
    return null;
  }
  return fetchApiJson(`/posts/${encodeURIComponent(normalizedSlug)}`, options, {
    allowNotFound: true,
  });
}

export async function resolveRedirect(pathname, options = {}) {
  const normalizedPath = String(pathname || "").trim().toLowerCase();
  if (!normalizedPath || !normalizedPath.startsWith("/")) {
    return null;
  }
  const query = new URLSearchParams({ path: normalizedPath });
  return fetchApiJson(`/redirects/resolve?${query.toString()}`, options, {
    allowNotFound: true,
  });
}

export function getAllowedArticleSlugs() {
  return [...ALLOWED_ARTICLE_SLUGS];
}
