export const DISALLOWED_CRAWLER_PREFIXES = Object.freeze(["/admin", "/api"]);

export function isPublicIndexablePath(pathname) {
  if (typeof pathname !== "string") {
    return false;
  }
  const trimmed = pathname.trim();
  if (!trimmed.startsWith("/") || trimmed.includes("..") || trimmed.includes("\\")) {
    return false;
  }
  const normalized = trimmed.toLowerCase();
  if (normalized !== "/" && !normalized.endsWith("/")) {
    return false;
  }
  for (const prefix of DISALLOWED_CRAWLER_PREFIXES) {
    if (normalized === prefix || normalized.startsWith(`${prefix}/`)) {
      return false;
    }
  }
  return true;
}
