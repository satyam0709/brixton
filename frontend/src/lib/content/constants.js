export const ALLOWED_PRODUCT_PREFIXES = new Set(["service", "products"]);

export const ALLOWED_ARTICLE_SLUGS = new Set([
  "innovations-in-brass-manufacturing-from-foundry-to-global-markets",
  "5-reasons-to-choose-brixton-power-for-your-brass-metal-needs",
  "how-brass-components-are-revolutionizing-global-industries",
  "the-legacy-of-excellence-in-brass-and-metal-manufacturing",
]);

export const RESERVED_ROOT_SLUGS = new Set([
  "about",
  "aboutus",
  "blog",
  "blogs",
  "contactus",
  "products",
  "service",
  "product-category",
  "team",
  "admin",
  "api",
]);

export const VALID_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const MAX_PRODUCT_LIMIT = 100;
export const DEFAULT_PRODUCT_LIMIT = 50;
export const DEFAULT_POST_LIMIT = 9;
export const DEFAULT_API_TIMEOUT_MS = 5000;
export const MIN_API_TIMEOUT_MS = 100;
export const MAX_API_TIMEOUT_MS = 30000;
