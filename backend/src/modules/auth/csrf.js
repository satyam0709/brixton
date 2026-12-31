import crypto from "node:crypto";
import { AppError } from "../../middleware/errors.js";

export function deriveCsrfToken({ sessionSecret, sessionId, csrfNonce }) {
  return crypto
    .createHmac("sha256", String(sessionSecret))
    .update(`${sessionId}:${csrfNonce}`)
    .digest("base64url");
}

export function verifyCsrfToken({ providedToken, sessionSecret, sessionId, csrfNonce }) {
  if (
    typeof providedToken !== "string" ||
    providedToken.trim() === "" ||
    typeof sessionSecret !== "string" ||
    sessionSecret === "" ||
    typeof sessionId !== "string" ||
    sessionId === "" ||
    typeof csrfNonce !== "string" ||
    csrfNonce === ""
  ) {
    return false;
  }

  const expectedToken = deriveCsrfToken({ sessionSecret, sessionId, csrfNonce });
  const providedBuffer = Buffer.from(providedToken.trim(), "utf8");
  const expectedBuffer = Buffer.from(expectedToken, "utf8");
  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }
  return crypto.timingSafeEqual(providedBuffer, expectedBuffer);
}

export function verifyAdminOrigin(request, { appOrigin }) {
  const originHeader = request.get("origin");
  const refererHeader = request.get("referer");
  const rawCandidate = originHeader || refererHeader;

  if (!rawCandidate) {
    throw new AppError({
      statusCode: 403,
      code: "CSRF_ORIGIN_MISMATCH",
      message: "Cross-origin admin request is not allowed",
    });
  }

  let parsedOrigin;
  try {
    parsedOrigin = new URL(rawCandidate).origin;
  } catch {
    throw new AppError({
      statusCode: 403,
      code: "CSRF_ORIGIN_MISMATCH",
      message: "Cross-origin admin request is not allowed",
    });
  }

  if (parsedOrigin !== appOrigin) {
    throw new AppError({
      statusCode: 403,
      code: "CSRF_ORIGIN_MISMATCH",
      message: "Cross-origin admin request is not allowed",
    });
  }
}

export function verifyLoginIntentHeader(request) {
  const headerValue = request.get("x-csrf-intent");
  if (headerValue !== "admin-login") {
    throw new AppError({
      statusCode: 403,
      code: "CSRF_HEADER_REQUIRED",
      message: "Missing required CSRF login header",
    });
  }
}

export function verifyPasswordResetIntentHeader(request) {
  const headerValue = request.get("x-csrf-intent");
  if (headerValue !== "admin-password-reset") {
    throw new AppError({
      statusCode: 403,
      code: "CSRF_HEADER_REQUIRED",
      message: "Missing required CSRF password reset header",
    });
  }
}
