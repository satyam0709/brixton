import { AppError } from "../../middleware/errors.js";

export const ALLOWED_PRODUCT_PREFIXES = new Set(["service", "products"]);
export const ALLOWED_PRODUCT_SORTS = new Set(["order", "name"]);
export const ALLOWED_POST_SORTS = new Set(["newest", "oldest"]);
export const DEFAULT_PRODUCT_LIMIT = 50;
export const DEFAULT_POST_LIMIT = 9;
export const MAX_LIMIT = 100;
export const MAX_PAGE_NUMBER = 10000;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PAGE_KEY_PATTERN = /^[a-z0-9-]+$/;
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/;
const LIMIT_INTEGER_PATTERN = /^[1-9]\d{0,5}$/;
const PRODUCT_QUERY_KEYS = new Set(["category", "page", "limit", "sort"]);
const POST_QUERY_KEYS = new Set(["page", "limit", "sort"]);

function throwValidationError(fields) {
  throw new AppError({
    statusCode: 422,
    code: "VALIDATION_ERROR",
    message: "Invalid request parameters",
    fields,
  });
}

function rejectUnknownQueryKeys(query, allowedKeys, errors) {
  for (const key of Object.keys(query || {})) {
    if (!allowedKeys.has(key)) {
      errors.push({
        field: key,
        message: "unexpected query parameter",
      });
    }
  }
}

function parseSinglePageParam(query, errors) {
  const rawPage = query?.page;
  if (rawPage === undefined) {
    return 1;
  }
  if (typeof rawPage !== "string" || !POSITIVE_INTEGER_PATTERN.test(rawPage)) {
    errors.push({
      field: "page",
      message: `must be a positive integer between 1 and ${MAX_PAGE_NUMBER}`,
    });
    return 1;
  }
  const parsed = Number(rawPage);
  if (!Number.isSafeInteger(parsed) || parsed > MAX_PAGE_NUMBER) {
    errors.push({
      field: "page",
      message: `must be a positive integer between 1 and ${MAX_PAGE_NUMBER}`,
    });
    return 1;
  }
  return parsed;
}

function parseSingleLimitParam(query, defaultLimit, errors) {
  const rawLimit = query?.limit;
  if (rawLimit === undefined) {
    return defaultLimit;
  }
  if (typeof rawLimit !== "string" || !LIMIT_INTEGER_PATTERN.test(rawLimit)) {
    errors.push({
      field: "limit",
      message: `must be a positive integer (capped at ${MAX_LIMIT})`,
    });
    return defaultLimit;
  }
  return Math.min(Number(rawLimit), MAX_LIMIT);
}

export function validateEmptyQuery(query) {
  const errors = [];
  rejectUnknownQueryKeys(query, new Set(), errors);
  if (errors.length > 0) {
    throwValidationError(errors);
  }
}

export function validatePageKeyParam(rawKey) {
  if (
    typeof rawKey !== "string" ||
    rawKey.length === 0 ||
    rawKey.length > 64 ||
    !PAGE_KEY_PATTERN.test(rawKey)
  ) {
    throwValidationError([
      {
        field: "key",
        message: "must be a lowercase page key containing letters, digits, or hyphens",
      },
    ]);
  }
  return rawKey;
}

export function validateSlugParam(rawSlug, fieldName = "slug") {
  if (
    typeof rawSlug !== "string" ||
    rawSlug.length === 0 ||
    rawSlug.length > 160 ||
    !SLUG_PATTERN.test(rawSlug)
  ) {
    throwValidationError([
      {
        field: fieldName,
        message: "must be a valid lowercase slug",
      },
    ]);
  }
  return rawSlug;
}

export function validateProductPathParams({ prefix, slug }) {
  const errors = [];
  if (typeof prefix !== "string" || !ALLOWED_PRODUCT_PREFIXES.has(prefix)) {
    errors.push({
      field: "prefix",
      message: 'must be "service" or "products"',
    });
  }
  if (
    typeof slug !== "string" ||
    slug.length === 0 ||
    slug.length > 160 ||
    !SLUG_PATTERN.test(slug)
  ) {
    errors.push({
      field: "slug",
      message: "must be a valid lowercase slug",
    });
  }
  if (errors.length > 0) {
    throwValidationError(errors);
  }
  return { prefix, slug };
}

export function validateProductListQuery(query) {
  const errors = [];
  rejectUnknownQueryKeys(query, PRODUCT_QUERY_KEYS, errors);

  let category = null;
  if (query?.category !== undefined) {
    if (
      typeof query.category !== "string" ||
      query.category.length === 0 ||
      query.category.length > 160 ||
      !SLUG_PATTERN.test(query.category)
    ) {
      errors.push({
        field: "category",
        message: "must be a valid lowercase category slug",
      });
    } else {
      category = query.category;
    }
  }

  const page = parseSinglePageParam(query, errors);
  const limit = parseSingleLimitParam(query, DEFAULT_PRODUCT_LIMIT, errors);

  let sort = "order";
  if (query?.sort !== undefined) {
    if (typeof query.sort !== "string" || !ALLOWED_PRODUCT_SORTS.has(query.sort)) {
      errors.push({
        field: "sort",
        message: 'must be "order" or "name"',
      });
    } else {
      sort = query.sort;
    }
  }

  if (errors.length > 0) {
    throwValidationError(errors);
  }

  return { category, page, limit, sort };
}

export function validatePostListQuery(query) {
  const errors = [];
  rejectUnknownQueryKeys(query, POST_QUERY_KEYS, errors);

  const page = parseSinglePageParam(query, errors);
  const limit = parseSingleLimitParam(query, DEFAULT_POST_LIMIT, errors);

  let sort = "newest";
  if (query?.sort !== undefined) {
    if (typeof query.sort !== "string" || !ALLOWED_POST_SORTS.has(query.sort)) {
      errors.push({
        field: "sort",
        message: 'must be "newest" or "oldest"',
      });
    } else {
      sort = query.sort;
    }
  }

  if (errors.length > 0) {
    throwValidationError(errors);
  }

  return { page, limit, sort };
}
