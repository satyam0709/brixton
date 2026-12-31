import { AppError } from "../../middleware/errors.js";

const LOGIN_ALLOWED_KEYS = new Set(["email", "password"]);
const REVOKE_ALLOWED_KEYS = new Set(["userId"]);
const PASSWORD_RESET_REQUEST_ALLOWED_KEYS = new Set(["email"]);
const PASSWORD_RESET_VERIFY_ALLOWED_KEYS = new Set(["token"]);
const PASSWORD_RESET_CONFIRM_ALLOWED_KEYS = new Set(["token", "password"]);
const EMAIL_PATTERN =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
const CONTROL_OR_LINE_BREAK_PATTERN = /[\x00-\x1F\x7F\u2028\u2029]/;
const ADMIN_ID_PATTERN = /^adm_[a-z0-9]{10,64}$/i;
const RESET_TOKEN_PATTERN = /^[A-Za-z0-9_-]{24,128}$/;
const MAX_PASSWORD_BYTES = 256;

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function validateLoginPayload(body) {
  if (!isPlainObject(body)) {
    throw new AppError({
      statusCode: 400,
      code: "INVALID_PAYLOAD",
      message: "Request body must be a JSON object",
    });
  }

  const errors = [];
  for (const key of Object.keys(body)) {
    if (!LOGIN_ALLOWED_KEYS.has(key)) {
      errors.push({ field: key, message: "unexpected field" });
    }
  }

  let email = null;
  if (typeof body.email !== "string") {
    errors.push({ field: "email", message: "is required" });
  } else if (CONTROL_OR_LINE_BREAK_PATTERN.test(body.email)) {
    errors.push({ field: "email", message: "must not contain control characters" });
  } else {
    const normalized = body.email.trim().toLowerCase();
    if (normalized.length === 0) {
      errors.push({ field: "email", message: "is required" });
    } else if (normalized.length > 254 || !EMAIL_PATTERN.test(normalized)) {
      errors.push({ field: "email", message: "must be a valid email address" });
    } else {
      email = normalized;
    }
  }

  let password = null;
  if (typeof body.password !== "string" || body.password.length === 0) {
    errors.push({ field: "password", message: "is required" });
  } else if (CONTROL_OR_LINE_BREAK_PATTERN.test(body.password)) {
    errors.push({ field: "password", message: "must not contain control characters" });
  } else if (Buffer.byteLength(body.password, "utf8") > MAX_PASSWORD_BYTES) {
    errors.push({ field: "password", message: "must be at most 256 bytes" });
  } else {
    password = body.password;
  }

  if (errors.length > 0) {
    throw new AppError({
      statusCode: 422,
      code: "VALIDATION_ERROR",
      message: "Invalid login payload",
      fields: errors,
    });
  }

  return { email, password };
}

export function validateRevokeSessionsPayload(body) {
  if (body === undefined || body === null) {
    return { userId: null };
  }
  if (!isPlainObject(body)) {
    throw new AppError({
      statusCode: 400,
      code: "INVALID_PAYLOAD",
      message: "Request body must be a JSON object",
    });
  }

  const errors = [];
  for (const key of Object.keys(body)) {
    if (!REVOKE_ALLOWED_KEYS.has(key)) {
      errors.push({ field: key, message: "unexpected field" });
    }
  }

  let userId = null;
  if (body.userId !== undefined && body.userId !== null && body.userId !== "") {
    if (typeof body.userId !== "string" || !ADMIN_ID_PATTERN.test(body.userId.trim())) {
      errors.push({ field: "userId", message: "must be a valid administrator ID" });
    } else {
      userId = body.userId.trim();
    }
  }

  if (errors.length > 0) {
    throw new AppError({
      statusCode: 422,
      code: "VALIDATION_ERROR",
      message: "Invalid session revocation payload",
      fields: errors,
    });
  }

  return { userId };
}

export function validatePasswordResetRequestPayload(body) {
  if (!isPlainObject(body)) {
    throw new AppError({
      statusCode: 400,
      code: "INVALID_PAYLOAD",
      message: "Request body must be a JSON object",
    });
  }

  const errors = [];
  for (const key of Object.keys(body)) {
    if (!PASSWORD_RESET_REQUEST_ALLOWED_KEYS.has(key)) {
      errors.push({ field: key, message: "unexpected field" });
    }
  }

  let email = null;
  if (typeof body.email !== "string") {
    errors.push({ field: "email", message: "is required" });
  } else if (CONTROL_OR_LINE_BREAK_PATTERN.test(body.email)) {
    errors.push({ field: "email", message: "must not contain control characters" });
  } else {
    const normalized = body.email.trim().toLowerCase();
    if (normalized.length === 0) {
      errors.push({ field: "email", message: "is required" });
    } else if (normalized.length > 254 || !EMAIL_PATTERN.test(normalized)) {
      errors.push({ field: "email", message: "must be a valid email address" });
    } else {
      email = normalized;
    }
  }

  if (errors.length > 0) {
    throw new AppError({
      statusCode: 422,
      code: "VALIDATION_ERROR",
      message: "Invalid password reset request",
      fields: errors,
    });
  }

  return { email };
}

export function validatePasswordResetVerifyPayload(body) {
  if (!isPlainObject(body)) {
    throw new AppError({
      statusCode: 400,
      code: "INVALID_PAYLOAD",
      message: "Request body must be a JSON object",
    });
  }

  const errors = [];
  for (const key of Object.keys(body)) {
    if (!PASSWORD_RESET_VERIFY_ALLOWED_KEYS.has(key)) {
      errors.push({ field: key, message: "unexpected field" });
    }
  }

  let token = null;
  if (typeof body.token !== "string" || body.token.trim().length === 0) {
    errors.push({ field: "token", message: "is required" });
  } else {
    const trimmed = body.token.trim();
    if (!RESET_TOKEN_PATTERN.test(trimmed)) {
      errors.push({ field: "token", message: "must be a valid reset token" });
    } else {
      token = trimmed;
    }
  }

  if (errors.length > 0) {
    throw new AppError({
      statusCode: 422,
      code: "VALIDATION_ERROR",
      message: "Invalid password reset token",
      fields: errors,
    });
  }

  return { token };
}

export function validatePasswordResetConfirmPayload(body) {
  if (!isPlainObject(body)) {
    throw new AppError({
      statusCode: 400,
      code: "INVALID_PAYLOAD",
      message: "Request body must be a JSON object",
    });
  }

  const errors = [];
  for (const key of Object.keys(body)) {
    if (!PASSWORD_RESET_CONFIRM_ALLOWED_KEYS.has(key)) {
      errors.push({ field: key, message: "unexpected field" });
    }
  }

  let token = null;
  if (typeof body.token !== "string" || body.token.trim().length === 0) {
    errors.push({ field: "token", message: "is required" });
  } else {
    const trimmed = body.token.trim();
    if (!RESET_TOKEN_PATTERN.test(trimmed)) {
      errors.push({ field: "token", message: "must be a valid reset token" });
    } else {
      token = trimmed;
    }
  }

  let password = null;
  if (typeof body.password !== "string" || body.password.length === 0) {
    errors.push({ field: "password", message: "is required" });
  } else if (CONTROL_OR_LINE_BREAK_PATTERN.test(body.password)) {
    errors.push({ field: "password", message: "must not contain control characters" });
  } else if (Buffer.byteLength(body.password, "utf8") > MAX_PASSWORD_BYTES) {
    errors.push({ field: "password", message: "must be at most 256 bytes" });
  } else {
    password = body.password;
  }

  if (errors.length > 0) {
    throw new AppError({
      statusCode: 422,
      code: "VALIDATION_ERROR",
      message: "Invalid password reset payload",
      fields: errors,
    });
  }

  return { token, password };
}
