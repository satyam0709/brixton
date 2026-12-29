export const ADMIN_SESSION_COOKIE_NAME = "brixton_admin_session";

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function parseCookies(cookieHeader) {
  const cookies = Object.create(null);
  if (typeof cookieHeader !== "string" || cookieHeader.trim() === "") {
    return cookies;
  }

  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const separatorIndex = pair.indexOf("=");
    if (separatorIndex <= 0) {
      continue;
    }
    const rawKey = pair.slice(0, separatorIndex).trim();
    if (!rawKey || DANGEROUS_KEYS.has(rawKey)) {
      continue;
    }
    const rawValue = pair.slice(separatorIndex + 1).trim();
    try {
      cookies[rawKey] = decodeURIComponent(rawValue);
    } catch {
      cookies[rawKey] = rawValue;
    }
  }

  return cookies;
}

export function serializeSessionCookie(rawToken, { maxAgeSeconds = 28800, secure = true } = {}) {
  const safeMaxAge = Math.max(0, Math.floor(Number(maxAgeSeconds) || 0));
  const encodedToken = encodeURIComponent(String(rawToken || ""));
  const segments = [
    `${ADMIN_SESSION_COOKIE_NAME}=${encodedToken}`,
    "Path=/",
    `Max-Age=${safeMaxAge}`,
    "HttpOnly",
  ];
  if (secure) {
    segments.push("Secure");
  }
  segments.push("SameSite=Strict");
  return segments.join("; ");
}

export function serializeClearedSessionCookie({ secure = true } = {}) {
  const segments = [
    `${ADMIN_SESSION_COOKIE_NAME}=`,
    "Path=/",
    "Max-Age=0",
    "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
    "HttpOnly",
  ];
  if (secure) {
    segments.push("Secure");
  }
  segments.push("SameSite=Strict");
  return segments.join("; ");
}
