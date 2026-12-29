import { isPublicIndexablePath } from "./constants.js";

const DEFAULT_SITE_URL = "http://localhost:3000";

export function resolveSiteUrl(envSource = process.env) {
  const raw = String(envSource?.SITE_URL || "").trim();
  if (!raw) {
    return DEFAULT_SITE_URL;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return DEFAULT_SITE_URL;
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, "");
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function buildCanonicalPath(pathname) {
  const raw = String(pathname || "/").trim();
  if (!raw || raw === "/") {
    return "/";
  }
  const withoutQuery = raw.split("?")[0].split("#")[0];
  const withLeading = withoutQuery.startsWith("/") ? withoutQuery : `/${withoutQuery}`;
  const collapsed = withLeading.replace(/\/{2,}/g, "/");
  return collapsed.endsWith("/") ? collapsed : `${collapsed}/`;
}

export function buildAbsoluteUrl(pathname, envSource = process.env) {
  const baseUrl = resolveSiteUrl(envSource);
  const canonicalPath = buildCanonicalPath(pathname);
  return `${baseUrl}${canonicalPath}`;
}

export function buildPageMetadata({
  title,
  description,
  pathname,
  seo = null,
  openGraphType = "website",
  robots = undefined,
} = {}) {
  const resolvedTitle =
    (typeof seo?.title === "string" && seo.title.trim()) ||
    title ||
    "Brixton Power Pvt Ltd";
  const resolvedDescription =
    (typeof seo?.description === "string" && seo.description.trim()) ||
    description ||
    "Precision-engineered brass and metal components from Brixton Power Pvt Ltd.";
  const canonicalPath = buildCanonicalPath(pathname);
  const canonicalUrl = buildAbsoluteUrl(canonicalPath);

  const metadata = {
    title: resolvedTitle,
    description: resolvedDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: resolvedTitle,
      description: resolvedDescription,
      url: canonicalUrl,
      type: openGraphType,
    },
  };

  if (robots) {
    metadata.robots = robots;
  }

  return metadata;
}

export function isSitemapEligibleEntry(entry) {
  if (!entry || typeof entry.url !== "string") {
    return false;
  }
  try {
    const parsed = new URL(entry.url);
    return isPublicIndexablePath(parsed.pathname);
  } catch {
    return false;
  }
}

export function isPublishedRecord(record) {
  return Boolean(record && record.status === "published");
}

export function buildSitemapEntries(
  {
    pages = {},
    categories = [],
    products = [],
    posts = [],
    archivePageSize = 12,
  } = {},
  envSource = process.env
) {
  const seen = new Set();
  const entries = [];

  function pushEntry(pathname, changeFrequency, priority, lastModified) {
    const canonicalPath = buildCanonicalPath(pathname);
    if (!isPublicIndexablePath(canonicalPath)) {
      return;
    }
    const url = buildAbsoluteUrl(canonicalPath, envSource);
    if (seen.has(url)) {
      return;
    }
    seen.add(url);
    const entry = {
      url,
      changeFrequency,
      priority,
    };
    if (lastModified) {
      const parsedDate = Date.parse(lastModified);
      if (!Number.isNaN(parsedDate)) {
        entry.lastModified = new Date(parsedDate);
      }
    }
    if (isSitemapEligibleEntry(entry)) {
      entries.push(entry);
    }
  }

  const publishedCategories = categories.filter(isPublishedRecord);
  const publishedProducts = products.filter(isPublishedRecord);
  const publishedPosts = posts.filter(isPublishedRecord);

  if (isPublishedRecord(pages.home)) {
    pushEntry("/", "weekly", 1.0, pages.home.updatedAt);
  }
  if (isPublishedRecord(pages.aboutus)) {
    pushEntry("/aboutus/", "monthly", 0.7, pages.aboutus.updatedAt);
  }
  if (publishedCategories.length > 0 || publishedProducts.length > 0) {
    pushEntry("/products/", "weekly", 0.9);
  }
  if (isPublishedRecord(pages.blogs) || publishedPosts.length > 0) {
    pushEntry("/blogs/", "weekly", 0.7, pages.blogs?.updatedAt);
  }
  if (isPublishedRecord(pages.contactus)) {
    pushEntry("/contactus/", "monthly", 0.7, pages.contactus.updatedAt);
  }

  for (const category of publishedCategories) {
    if (!category.slug) {
      continue;
    }
    const categoryPath = category.legacyPath || `/product-category/${category.slug}/`;
    pushEntry(categoryPath, "weekly", 0.8, category.updatedAt);
    const count = Number(category.productCount || 0);
    if (count > archivePageSize) {
      const totalPages = Math.ceil(count / archivePageSize);
      for (let pageNumber = 2; pageNumber <= totalPages; pageNumber += 1) {
        pushEntry(
          `/product-category/${category.slug}/page/${pageNumber}/`,
          "weekly",
          0.6
        );
      }
    }
  }

  for (const product of publishedProducts) {
    const productPath = product.legacyPath;
    if (
      typeof productPath === "string" &&
      (productPath.startsWith("/service/") || productPath.startsWith("/products/"))
    ) {
      pushEntry(productPath, "monthly", 0.8, product.updatedAt);
    }
  }

  for (const post of publishedPosts) {
    const postPath = post.legacyPath || (post.slug ? `/${post.slug}/` : "");
    if (postPath) {
      pushEntry(postPath, "monthly", 0.6, post.publishedAt || post.updatedAt);
    }
  }

  return entries;
}
