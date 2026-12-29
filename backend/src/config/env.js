import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
export const backendRootDir = path.resolve(moduleDir, "..", "..");

const ALLOWED_NODE_ENVS = new Set(["development", "test", "production"]);
const ALLOWED_MAIL_MODES = new Set(["capture", "smtp"]);
const ALLOWED_CONTENT_STORE_MODES = new Set(["mongo", "file"]);
const TEST_DB_NAME_PATTERN = /(?:_test$|^brixton_test)/i;
const NON_PROD_DB_NAME_PATTERN = /(?:^|_|-)(?:dev|test|preview)(?:$|_|-)/i;
const BODY_LIMIT_PATTERN = /^(\d+)(b|kb|mb)$/i;
const MAX_BODY_LIMIT_BYTES = 1024 * 1024;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TEST_EMAIL_DOMAIN_PATTERN = /@(?:example\.test|example\.com)$/i;
const CONTROL_OR_LINE_BREAK_PATTERN = /[\x00-\x1F\x7F\u2028\u2029]/;
const WEAK_SECRET_PREFIX_PATTERN = /^(?:test|dev|example|changeme|placeholder|secret|password|brixton)/i;
const WEAK_SECRET_SUBSTRING_PATTERN = /(?:example\.test|changeme|dev-only|test-secret)/i;
const BODY_LIMIT_MULTIPLIERS = {
  b: 1,
  kb: 1024,
  mb: 1024 * 1024,
};

let ephemeralDevSessionSecret = null;

function getEphemeralDevSessionSecret() {
  if (!ephemeralDevSessionSecret) {
    ephemeralDevSessionSecret = crypto.randomBytes(32).toString("hex");
  }
  return ephemeralDevSessionSecret;
}

function validateSessionSecret({ rawValue, nodeEnv, errors }) {
  const isMissing = rawValue === undefined || String(rawValue).trim() === "";
  if (isMissing) {
    if (nodeEnv === "production") {
      errors.push({ field: "SESSION_SECRET", message: "is required in production" });
      return null;
    }
    return getEphemeralDevSessionSecret();
  }

  const rawString = String(rawValue);
  if (CONTROL_OR_LINE_BREAK_PATTERN.test(rawString)) {
    errors.push({
      field: "SESSION_SECRET",
      message: "must not contain control characters or line breaks",
    });
    return null;
  }

  const trimmed = rawString.trim();
  if (trimmed.length < 32) {
    errors.push({
      field: "SESSION_SECRET",
      message: "must be at least 32 characters",
    });
    return null;
  }

  if (
    nodeEnv === "production" &&
    (WEAK_SECRET_PREFIX_PATTERN.test(trimmed) || WEAK_SECRET_SUBSTRING_PATTERN.test(trimmed))
  ) {
    errors.push({
      field: "SESSION_SECRET",
      message: "production environment cannot use a weak or placeholder secret",
    });
    return null;
  }

  return trimmed;
}

export class ConfigValidationError extends Error {
  constructor(fields) {
    const summary = fields
      .map((entry) => `${entry.field}: ${entry.message}`)
      .join("; ");
    super(`Invalid environment configuration: ${summary}`);
    this.name = "ConfigValidationError";
    this.code = "INVALID_CONFIG";
    this.fields = fields;
  }
}

export function redactMongoUri(mongoUri) {
  if (typeof mongoUri !== "string") {
    return "";
  }
  return mongoUri.replace(/^(mongodb(?:\+srv)?:\/\/)([^/@?#]+)@/i, "$1<redacted>@");
}

export function extractDatabaseName(mongoUri) {
  if (typeof mongoUri !== "string") {
    return null;
  }
  const match = mongoUri.trim().match(/^mongodb(?:\+srv)?:\/\/[^/?#]+\/([^/?#]+)/i);
  if (!match || !match[1]) {
    return null;
  }
  try {
    const decoded = decodeURIComponent(match[1]).trim();
    return decoded.length > 0 ? decoded : null;
  } catch {
    return null;
  }
}

function parseIntegerInRange({
  rawValue,
  field,
  fallback,
  min,
  max,
  errors,
}) {
  if (rawValue === undefined || rawValue === "") {
    return fallback;
  }
  const stringValue = String(rawValue).trim();
  if (!/^-?\d+$/.test(stringValue)) {
    errors.push({ field, message: `must be an integer between ${min} and ${max}` });
    return fallback;
  }
  const parsed = Number(stringValue);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    errors.push({ field, message: `must be an integer between ${min} and ${max}` });
    return fallback;
  }
  return parsed;
}

function parseBooleanFlag({ rawValue, field, fallback, errors }) {
  if (rawValue === undefined || rawValue === "") {
    return fallback;
  }
  if (typeof rawValue === "boolean") {
    return rawValue;
  }
  const normalized = String(rawValue).trim().toLowerCase();
  if (normalized === "true") {
    return true;
  }
  if (normalized === "false") {
    return false;
  }
  errors.push({ field, message: 'must be "true" or "false"' });
  return fallback;
}

function validateOrigin({ rawValue, nodeEnv, errors }) {
  const isMissing = rawValue === undefined || String(rawValue).trim() === "";
  if (isMissing) {
    if (nodeEnv === "production") {
      errors.push({ field: "APP_ORIGIN", message: "is required in production" });
      return null;
    }
    return "http://localhost:3000";
  }

  const trimmed = String(rawValue).trim();
  let parsedUrl;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    errors.push({ field: "APP_ORIGIN", message: "must be a valid http or https origin URL" });
    return null;
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    errors.push({ field: "APP_ORIGIN", message: "must use http or https protocol" });
    return null;
  }

  if (
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash ||
    (parsedUrl.pathname !== "/" && parsedUrl.pathname !== "") ||
    trimmed !== parsedUrl.origin
  ) {
    errors.push({
      field: "APP_ORIGIN",
      message: "must be a bare origin without credentials, path, query, or fragment",
    });
    return null;
  }

  return parsedUrl.origin;
}

function validateBodyLimit({
  rawValue,
  field,
  fallback,
  maxBytes,
  maxLabel,
  errors,
}) {
  if (rawValue === undefined || rawValue === "") {
    return fallback;
  }
  const trimmed = String(rawValue).trim().toLowerCase();
  const match = trimmed.match(BODY_LIMIT_PATTERN);
  if (!match) {
    errors.push({
      field,
      message: "must match positive integer with unit b, kb, or mb",
    });
    return fallback;
  }
  const amount = Number(match[1]);
  const unit = match[2];
  const bytes = amount * BODY_LIMIT_MULTIPLIERS[unit];
  if (!Number.isFinite(bytes) || bytes <= 0 || bytes > maxBytes) {
    errors.push({
      field,
      message: `must be greater than 0 and at most ${maxLabel}`,
    });
    return fallback;
  }
  return trimmed;
}

function validateMongoUri({ rawValue, nodeEnv, requireExplicitMongoUri, errors }) {
  const hasKey = rawValue !== undefined;
  let candidate;

  if (hasKey) {
    if (typeof rawValue !== "string" || rawValue.trim() === "") {
      errors.push({ field: "MONGODB_URI", message: "must not be empty" });
      return null;
    }
    candidate = rawValue.trim();
  } else if (nodeEnv === "production" || requireExplicitMongoUri) {
    errors.push({ field: "MONGODB_URI", message: "is required" });
    return null;
  } else if (nodeEnv === "test") {
    candidate = "mongodb://127.0.0.1:27017/brixton_test";
  } else {
    candidate = "mongodb://127.0.0.1:27017/brixton_dev";
  }

  if (!/^mongodb(?:\+srv)?:\/\//i.test(candidate)) {
    errors.push({
      field: "MONGODB_URI",
      message: "must start with mongodb:// or mongodb+srv://",
    });
    return null;
  }

  if (/\s/.test(candidate)) {
    errors.push({
      field: "MONGODB_URI",
      message: "must not contain whitespace",
    });
    return null;
  }

  const databaseName = extractDatabaseName(candidate);
  if (!databaseName) {
    errors.push({
      field: "MONGODB_URI",
      message: "must include a non-empty database name path segment",
    });
    return null;
  }

  if (nodeEnv === "test" && !TEST_DB_NAME_PATTERN.test(databaseName)) {
    errors.push({
      field: "MONGODB_URI",
      message: "test environment must use an isolated database ending in _test or starting with brixton_test",
    });
    return null;
  }

  if (nodeEnv === "production" && NON_PROD_DB_NAME_PATTERN.test(databaseName)) {
    errors.push({
      field: "MONGODB_URI",
      message: "production environment must not target a dev, test, or preview database",
    });
    return null;
  }

  return candidate;
}

function validateCatalogueFile({ rawValue, nodeEnv, allowPreviewContent, errors }) {
  const defaultRelativePath = allowPreviewContent
    ? path.join("data", "preview", "catalogue.json")
    : path.join("data", "approved", "catalogue.json");
  const resolvedPath =
    rawValue !== undefined && String(rawValue).trim() !== ""
      ? path.resolve(backendRootDir, String(rawValue).trim())
      : path.resolve(backendRootDir, defaultRelativePath);

  if (nodeEnv === "production") {
    const normalizedSegments = resolvedPath
      .replaceAll("\\", "/")
      .toLowerCase()
      .split("/");
    if (
      normalizedSegments.includes("preview") ||
      normalizedSegments.includes("fixtures") ||
      normalizedSegments.includes("fixture")
    ) {
      errors.push({
        field: "CATALOGUE_FILE",
        message: "production environment cannot reference preview or fixture catalogue paths",
      });
    }
  }

  return resolvedPath;
}

function validateEmailAddress({ rawValue, field, nodeEnv, defaultValue, errors }) {
  const isMissing = rawValue === undefined || String(rawValue).trim() === "";
  if (isMissing) {
    if (nodeEnv === "production") {
      errors.push({ field, message: "is required in production" });
      return null;
    }
    return defaultValue;
  }

  const trimmed = String(rawValue).trim();
  if (trimmed.length > 254 || !EMAIL_PATTERN.test(trimmed)) {
    errors.push({ field, message: "must be a valid email address" });
    return null;
  }

  if (nodeEnv === "production" && TEST_EMAIL_DOMAIN_PATTERN.test(trimmed)) {
    errors.push({
      field,
      message: "production environment cannot use example.test or example.com addresses",
    });
    return null;
  }

  return trimmed;
}

export function getEnv(source = process.env, options = {}) {
  const errors = [];
  const rawNodeEnv = source.NODE_ENV ?? "development";
  const nodeEnv = String(rawNodeEnv).trim().toLowerCase();
  if (!ALLOWED_NODE_ENVS.has(nodeEnv)) {
    errors.push({
      field: "NODE_ENV",
      message: "must be one of development, test, or production",
    });
  }

  const effectiveNodeEnv = ALLOWED_NODE_ENVS.has(nodeEnv) ? nodeEnv : "development";
  const port = parseIntegerInRange({
    rawValue: source.PORT,
    field: "PORT",
    fallback: 5000,
    min: 1,
    max: 65535,
    errors,
  });

  const appOrigin = validateOrigin({
    rawValue: source.APP_ORIGIN,
    nodeEnv: effectiveNodeEnv,
    errors,
  });

  const jsonBodyLimit = validateBodyLimit({
    rawValue: source.JSON_BODY_LIMIT,
    field: "JSON_BODY_LIMIT",
    fallback: "100kb",
    maxBytes: MAX_BODY_LIMIT_BYTES,
    maxLabel: "1mb",
    errors,
  });

  const enquiryBodyLimit = validateBodyLimit({
    rawValue: source.ENQUIRY_BODY_LIMIT,
    field: "ENQUIRY_BODY_LIMIT",
    fallback: "16kb",
    maxBytes: 64 * 1024,
    maxLabel: "64kb",
    errors,
  });

  const enquiryRateLimitWindowMs = parseIntegerInRange({
    rawValue: source.ENQUIRY_RATE_LIMIT_WINDOW_MS,
    field: "ENQUIRY_RATE_LIMIT_WINDOW_MS",
    fallback: 900000,
    min: 1000,
    max: 86400000,
    errors,
  });

  const enquiryRateLimitMax = parseIntegerInRange({
    rawValue: source.ENQUIRY_RATE_LIMIT_MAX,
    field: "ENQUIRY_RATE_LIMIT_MAX",
    fallback: 10,
    min: 1,
    max: 1000,
    errors,
  });

  const mailMaxAttempts = parseIntegerInRange({
    rawValue: source.MAIL_MAX_ATTEMPTS,
    field: "MAIL_MAX_ATTEMPTS",
    fallback: 5,
    min: 1,
    max: 20,
    errors,
  });

  const mailLeaseMs = parseIntegerInRange({
    rawValue: source.MAIL_LEASE_MS,
    field: "MAIL_LEASE_MS",
    fallback: 30000,
    min: 1000,
    max: 300000,
    errors,
  });

  const mailRetryBaseMs = parseIntegerInRange({
    rawValue: source.MAIL_RETRY_BASE_MS,
    field: "MAIL_RETRY_BASE_MS",
    fallback: 5000,
    min: 100,
    max: 300000,
    errors,
  });

  const mailWorkerIntervalMs = parseIntegerInRange({
    rawValue: source.MAIL_WORKER_INTERVAL_MS,
    field: "MAIL_WORKER_INTERVAL_MS",
    fallback: 5000,
    min: 250,
    max: 300000,
    errors,
  });

  const mongodbUri = validateMongoUri({
    rawValue: source.MONGODB_URI,
    nodeEnv: effectiveNodeEnv,
    requireExplicitMongoUri: Boolean(options.requireExplicitMongoUri),
    errors,
  });

  const dbConnectTimeoutMs = parseIntegerInRange({
    rawValue: source.DB_CONNECT_TIMEOUT_MS,
    field: "DB_CONNECT_TIMEOUT_MS",
    fallback: 5000,
    min: 100,
    max: 60000,
    errors,
  });

  const shutdownTimeoutMs = parseIntegerInRange({
    rawValue: source.SHUTDOWN_TIMEOUT_MS,
    field: "SHUTDOWN_TIMEOUT_MS",
    fallback: 10000,
    min: 100,
    max: 60000,
    errors,
  });

  const allowPreviewContent = parseBooleanFlag({
    rawValue: source.ALLOW_PREVIEW_CONTENT,
    field: "ALLOW_PREVIEW_CONTENT",
    fallback: false,
    errors,
  });

  if (effectiveNodeEnv === "production" && allowPreviewContent) {
    errors.push({
      field: "ALLOW_PREVIEW_CONTENT",
      message: "Preview content cannot be enabled in production",
    });
  }

  const catalogueFile = validateCatalogueFile({
    rawValue: source.CATALOGUE_FILE,
    nodeEnv: effectiveNodeEnv,
    allowPreviewContent,
    errors,
  });

  const rawMailMode =
    source.MAIL_MODE === undefined || source.MAIL_MODE === ""
      ? effectiveNodeEnv === "production"
        ? "smtp"
        : "capture"
      : String(source.MAIL_MODE).trim().toLowerCase();

  if (!ALLOWED_MAIL_MODES.has(rawMailMode)) {
    errors.push({ field: "MAIL_MODE", message: 'must be "capture" or "smtp"' });
  } else if (effectiveNodeEnv === "production" && rawMailMode === "capture") {
    errors.push({
      field: "MAIL_MODE",
      message: "production environment cannot use capture mail mode",
    });
  }

  const smtpHost =
    source.SMTP_HOST === undefined || source.SMTP_HOST === ""
      ? "127.0.0.1"
      : String(source.SMTP_HOST).trim();

  const smtpPort = parseIntegerInRange({
    rawValue: source.SMTP_PORT,
    field: "SMTP_PORT",
    fallback: 1025,
    min: 1,
    max: 65535,
    errors,
  });

  const smtpUser = source.SMTP_USER ? String(source.SMTP_USER).trim() : "";
  const smtpPass = source.SMTP_PASS ? String(source.SMTP_PASS) : "";

  const mailFrom = validateEmailAddress({
    rawValue: source.MAIL_FROM,
    field: "MAIL_FROM",
    nodeEnv: effectiveNodeEnv,
    defaultValue: "preview@example.test",
    errors,
  });

  const enquiryTo = validateEmailAddress({
    rawValue: source.ENQUIRY_TO,
    field: "ENQUIRY_TO",
    nodeEnv: effectiveNodeEnv,
    defaultValue: "inbox@example.test",
    errors,
  });

  const sessionSecret = validateSessionSecret({
    rawValue: source.SESSION_SECRET,
    nodeEnv: effectiveNodeEnv,
    errors,
  });

  const adminCookieSecure = parseBooleanFlag({
    rawValue: source.ADMIN_COOKIE_SECURE,
    field: "ADMIN_COOKIE_SECURE",
    fallback: true,
    errors,
  });

  if (effectiveNodeEnv === "production" && !adminCookieSecure) {
    errors.push({
      field: "ADMIN_COOKIE_SECURE",
      message: "Secure admin cookies cannot be disabled in production",
    });
  }

  const adminSessionTtlMs = parseIntegerInRange({
    rawValue: source.ADMIN_SESSION_TTL_MS,
    field: "ADMIN_SESSION_TTL_MS",
    fallback: 28800000,
    min: 60000,
    max: 604800000,
    errors,
  });

  const adminSessionIdleTtlMs = parseIntegerInRange({
    rawValue: source.ADMIN_SESSION_IDLE_TTL_MS,
    field: "ADMIN_SESSION_IDLE_TTL_MS",
    fallback: 3600000,
    min: 1000,
    max: 604800000,
    errors,
  });

  const adminLoginRateLimitWindowMs = parseIntegerInRange({
    rawValue: source.ADMIN_LOGIN_RATE_LIMIT_WINDOW_MS,
    field: "ADMIN_LOGIN_RATE_LIMIT_WINDOW_MS",
    fallback: 900000,
    min: 1000,
    max: 86400000,
    errors,
  });

  const adminLoginRateLimitMax = parseIntegerInRange({
    rawValue: source.ADMIN_LOGIN_RATE_LIMIT_MAX,
    field: "ADMIN_LOGIN_RATE_LIMIT_MAX",
    fallback: 5,
    min: 1,
    max: 100,
    errors,
  });

  const rawContentStoreMode =
    source.CONTENT_STORE_MODE === undefined || String(source.CONTENT_STORE_MODE).trim() === ""
      ? "mongo"
      : String(source.CONTENT_STORE_MODE).trim().toLowerCase();
  if (!ALLOWED_CONTENT_STORE_MODES.has(rawContentStoreMode)) {
    errors.push({
      field: "CONTENT_STORE_MODE",
      message: 'must be "mongo" or "file"',
    });
  }
  const contentStoreMode = ALLOWED_CONTENT_STORE_MODES.has(rawContentStoreMode)
    ? rawContentStoreMode
    : "mongo";

  const mediaUploadDir =
    source.MEDIA_UPLOAD_DIR !== undefined && String(source.MEDIA_UPLOAD_DIR).trim() !== ""
      ? path.resolve(backendRootDir, String(source.MEDIA_UPLOAD_DIR).trim())
      : path.join(backendRootDir, "storage", "media", "uploads");

  const mediaUploadMaxBytes = parseIntegerInRange({
    rawValue: source.MEDIA_UPLOAD_MAX_BYTES,
    field: "MEDIA_UPLOAD_MAX_BYTES",
    fallback: 5242880,
    min: 10240,
    max: 10485760,
    errors,
  });

  if (errors.length > 0) {
    throw new ConfigValidationError(errors);
  }

  return {
    nodeEnv: effectiveNodeEnv,
    port,
    appOrigin,
    jsonBodyLimit,
    enquiryBodyLimit,
    enquiryRateLimitWindowMs,
    enquiryRateLimitMax,
    mongodbUri,
    databaseName: extractDatabaseName(mongodbUri),
    dbConnectTimeoutMs,
    shutdownTimeoutMs,
    allowPreviewContent,
    catalogueFile,
    contentStoreMode,
    mediaUploadDir,
    mediaUploadMaxBytes,
    mailMode: rawMailMode,
    mailMaxAttempts,
    mailLeaseMs,
    mailRetryBaseMs,
    mailWorkerIntervalMs,
    smtpHost,
    smtpPort,
    smtpUser,
    smtpPass,
    mailFrom,
    enquiryTo,
    sessionSecret,
    adminCookieSecure,
    adminSessionTtlMs,
    adminSessionIdleTtlMs,
    adminLoginRateLimitWindowMs,
    adminLoginRateLimitMax,
  };
}
