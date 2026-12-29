import { redactMongoUri } from "../../config/env.js";

const CONTROL_CHARS_PATTERN = /[\x00-\x1F\x7F\u2028\u2029]+/g;
const URI_CREDENTIALS_PATTERN = /((?:smtp|smtps|http|https):\/\/)([^/@\s]+)@/gi;
const EMAIL_ADDRESS_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const MAX_ERROR_LENGTH = 240;

export function redactMailError(error, { secrets = [] } = {}) {
  const baseMessage = error?.code
    ? `[${error.code}] ${error.message || "Delivery failed"}`
    : error instanceof Error
      ? error.message || "Mail delivery failed"
      : String(error || "Mail delivery failed");

  let redacted = redactMongoUri(baseMessage);

  for (const secret of secrets) {
    if (typeof secret === "string" && secret.length > 0) {
      redacted = redacted.replaceAll(secret, "<redacted-secret>");
    }
  }

  redacted = redacted
    .replace(URI_CREDENTIALS_PATTERN, "$1<redacted>@")
    .replace(EMAIL_ADDRESS_PATTERN, "<redacted-email>")
    .replace(CONTROL_CHARS_PATTERN, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (redacted.length > MAX_ERROR_LENGTH) {
    return `${redacted.slice(0, MAX_ERROR_LENGTH - 3)}...`;
  }

  return redacted || "Mail delivery failed";
}
