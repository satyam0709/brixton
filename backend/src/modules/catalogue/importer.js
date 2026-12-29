import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ALLOWED_STAGES,
  BLOCKING_PUBLISH_FLAGS,
  collectMediaReferences,
  validateCatalogueDocument,
  validateCategoryRecord,
  validatePageRecord,
  validatePostRecord,
  validateProductRecord,
  validateSettingsRecord,
} from "./catalogueSchema.js";

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(moduleDir, "..", "..", "..");
const repoRoot = path.resolve(backendRoot, "..");

export const DEFAULT_SOURCE_PATH = path.join(
  repoRoot,
  "frontend",
  "src",
  "lib",
  "content",
  "generated",
  "catalogue-fixture.json"
);
export const DEFAULT_MEDIA_ROOT = path.join(repoRoot, "frontend", "public", "media");
export const DEFAULT_APPROVED_TARGET = path.join(
  backendRoot,
  "data",
  "approved",
  "catalogue.json"
);
export const DEFAULT_PREVIEW_TARGET = path.join(
  backendRoot,
  "data",
  "preview",
  "catalogue.json"
);

const HTTRACK_MARKERS = new Set([
  "hts-log.txt",
  "hts-cache",
  "wp-content",
  "wp-includes",
  "wp-json",
  "wordpress-clone",
]);

const KNOWN_FLAGGED_MEDIA = new Map([
  ["/media/blog/blog4-768x361.webp", "baked-in-banner-text-and-small-variant"],
  ["/media/home/32595-1_converted.webp", "subject-mismatch-and-200px-source"],
  ["/media/home/2148816428-1_converted.webp", "subject-mismatch-and-200px-source"],
  ["/media/home/image-106_converted.webp", "rms-watermark-and-200px-source"],
  ["/media/home/132625-1_converted.webp", "200px-low-resolution-source"],
  ["/media/home/image-107_converted.webp", "200px-low-resolution-source"],
]);

function sortKeysDeep(value) {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value !== null && typeof value === "object") {
    const sorted = {};
    for (const key of Object.keys(value).sort()) {
      sorted[key] = sortKeysDeep(value[key]);
    }
    return sorted;
  }
  return value;
}

function canonicalJson(value) {
  return JSON.stringify(sortKeysDeep(value));
}

function uniqueSortedFlags(flags) {
  return [...new Set(flags.filter(Boolean))].sort();
}

export function assertNotHttrackDump(sourcePath) {
  if (!sourcePath || !fs.existsSync(sourcePath)) {
    const error = new Error(`Import source does not exist: ${sourcePath}`);
    error.code = "SOURCE_NOT_FOUND";
    throw error;
  }

  const normalizedPath = sourcePath.replaceAll("\\", "/").toLowerCase();
  if (
    normalizedPath.endsWith(".html") ||
    normalizedPath.endsWith(".htm") ||
    normalizedPath.includes("/wordpress-clone/") ||
    normalizedPath.includes("/hts-cache/")
  ) {
    const error = new Error(
      "Raw HTTrack or HTML dump inputs are forbidden. Provide normalized JSON fixtures."
    );
    error.code = "HTTRACK_DUMP_FORBIDDEN";
    throw error;
  }

  const stats = fs.statSync(sourcePath);
  if (stats.isDirectory()) {
    const entries = fs.readdirSync(sourcePath);
    const lowerEntries = new Set(entries.map((entry) => entry.toLowerCase()));
    for (const marker of HTTRACK_MARKERS) {
      if (lowerEntries.has(marker)) {
        const error = new Error(
          `Detected HTTrack/WordPress marker "${marker}" in source directory. Raw dumps are forbidden.`
        );
        error.code = "HTTRACK_DUMP_FORBIDDEN";
        throw error;
      }
    }
    const hasHtml = entries.some((entry) => /\.(?:html?|php)$/i.test(entry));
    const hasStructuredJson =
      lowerEntries.has("catalogue-fixture.json") ||
      (lowerEntries.has("categories.json") && lowerEntries.has("products.json"));
    if (hasHtml && !hasStructuredJson) {
      const error = new Error(
        "Source directory contains HTML/PHP files without structured catalogue JSON. Raw dumps are forbidden."
      );
      error.code = "HTTRACK_DUMP_FORBIDDEN";
      throw error;
    }
  }
}

function readJsonFile(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function loadSourceBundle(sourcePath) {
  const stats = fs.statSync(sourcePath);
  if (stats.isFile()) {
    const parsed = readJsonFile(sourcePath);
    return {
      settings: parsed.settings ?? null,
      pages: parsed.pages && typeof parsed.pages === "object" ? parsed.pages : {},
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      products: Array.isArray(parsed.products) ? parsed.products : [],
      posts: Array.isArray(parsed.posts) ? parsed.posts : [],
    };
  }

  const bundleFile = path.join(sourcePath, "catalogue-fixture.json");
  if (fs.existsSync(bundleFile)) {
    return loadSourceBundle(bundleFile);
  }

  const categoriesFile = path.join(sourcePath, "categories.json");
  const productsFile = path.join(sourcePath, "products.json");
  if (!fs.existsSync(categoriesFile) || !fs.existsSync(productsFile)) {
    const error = new Error(
      "Source directory must contain catalogue-fixture.json or both categories.json and products.json"
    );
    error.code = "INVALID_SOURCE";
    throw error;
  }

  return {
    settings: null,
    pages: {},
    categories: readJsonFile(categoriesFile),
    products: readJsonFile(productsFile),
    posts: [],
  };
}

function normalizeImage(image) {
  if (!image || typeof image !== "object") {
    return null;
  }
  return {
    src: String(image.src || "").trim(),
    alt: String(image.alt ?? ""),
    width: image.width,
    height: image.height,
  };
}

function normalizeCategory(raw, index) {
  const slug = String(raw.slug || "").trim();
  const approved = raw.approved === true;
  const status = approved && raw.status === "published" ? "published" : "draft";
  const flags = Array.isArray(raw.approvalFlags) ? [...raw.approvalFlags] : [];
  if (!approved || status !== "published") {
    flags.push("unapproved-draft");
  }
  if (/fastners|enginerring/i.test(`${raw.name || ""} ${slug} ${raw.legacyPath || ""}`)) {
    flags.push("spelling-review");
  }

  return {
    id: String(raw.id || `cat-${slug}`).trim(),
    name: String(raw.name || "").trim(),
    slug,
    legacyPath: String(raw.legacyPath || `/product-category/${slug}/`).trim(),
    sortOrder: raw.sortOrder ?? index + 1,
    image: normalizeImage(raw.image),
    productCount: typeof raw.productCount === "number" ? raw.productCount : 0,
    status,
    approved,
    approvalFlags: uniqueSortedFlags(flags),
  };
}

function normalizeProduct(raw, index) {
  const approved = raw.approved === true;
  const status = approved && raw.status === "published" ? "published" : "draft";
  const thumbnail = normalizeImage(raw.thumbnail ?? raw.image ?? null);
  const featuredImage = normalizeImage(raw.featuredImage ?? null);
  const types = Array.isArray(raw.types)
    ? raw.types.map((item) => ({
        name: String(item?.name || "").trim(),
        description: String(item?.description ?? ""),
        image: normalizeImage(item?.image ?? null),
      }))
    : [];
  const sections = Array.isArray(raw.sections)
    ? raw.sections.map((section) => {
        const normalizedSection = {
          heading: String(section?.heading || "").trim(),
        };
        if (Array.isArray(section?.items)) {
          normalizedSection.items = section.items.map((item) => String(item));
        }
        if (Array.isArray(section?.paragraphs)) {
          normalizedSection.paragraphs = section.paragraphs.map((item) => String(item));
        }
        return normalizedSection;
      })
    : [];
  const overview = typeof raw.overview === "string" ? raw.overview : "";
  const provisionalName = Boolean(raw.provisionalName || raw.nameFromSlug);
  const detailStatus =
    raw.detailStatus ||
    (!overview && types.length === 0 && sections.length === 0 ? "Empty" : "Present");
  const imageStatus =
    raw.imageStatus ||
    (featuredImage
      ? "Larger available"
      : thumbnail
        ? "Thumbnail only"
        : "Missing");

  const flags = Array.isArray(raw.approvalFlags) ? [...raw.approvalFlags] : [];
  if (provisionalName) {
    flags.push("provisional-name");
  }
  if (
    detailStatus === "Empty" ||
    (!overview && types.length === 0 && sections.length === 0)
  ) {
    flags.push("missing-detail-html");
  }
  if (imageStatus === "No image tag") {
    flags.push("no-image-tag");
  } else if (!thumbnail && !featuredImage) {
    flags.push("missing-image");
  }
  if (thumbnail && !featuredImage) {
    flags.push("thumbnail-only");
  }
  if (types.length > 0 && types.every((item) => !item.image)) {
    flags.push("missing-variant-images");
  }
  if (
    /terminsal|fastners|enginerring/i.test(
      `${raw.name || ""} ${raw.slug || ""} ${raw.legacyPath || ""}`
    )
  ) {
    flags.push("spelling-review");
  }
  if (
    String(raw.categorySlug || "").trim() === "brass-auto-parts" &&
    /electric terminals/i.test(String(raw.name || ""))
  ) {
    flags.push("category-review");
  }
  if (!approved || status !== "published") {
    flags.push("unapproved-draft");
  }

  return {
    id: String(raw.id || "").trim(),
    slug: String(raw.slug || "").trim(),
    legacyPath: String(raw.legacyPath || "").trim(),
    categorySlug: String(raw.categorySlug || "").trim(),
    name: String(raw.name || "").trim(),
    sortOrder: raw.sortOrder ?? index + 1,
    thumbnail,
    featuredImage,
    overview,
    types,
    sections,
    provisionalName,
    detailStatus,
    imageStatus,
    status,
    approved,
    approvalFlags: uniqueSortedFlags(flags),
    seo: raw.seo && typeof raw.seo === "object" ? raw.seo : {},
  };
}

function normalizePost(raw) {
  const approved = raw.approved === true;
  const status = approved && raw.status === "published" ? "published" : "draft";
  const cover = normalizeImage(raw.cover ?? null);
  const flags = Array.isArray(raw.approvalFlags) ? [...raw.approvalFlags] : [];
  if (!raw.publishedAt) {
    flags.push("unverified-publish-date");
  }
  if (!cover) {
    flags.push("missing-cover-image");
  } else if (/blog4-768x361/i.test(cover.src)) {
    flags.push("baked-in-banner-cover");
  }
  if (!approved || status !== "published") {
    flags.push("unapproved-draft");
  }

  return {
    id: String(raw.id || "").trim(),
    title: String(raw.title || "").trim(),
    slug: String(raw.slug || "").trim(),
    legacyPath: String(raw.legacyPath || "").trim(),
    cover,
    excerpt: String(raw.excerpt ?? ""),
    bodyBlocks: Array.isArray(raw.bodyBlocks) ? raw.bodyBlocks : [],
    publishedAt: raw.publishedAt ?? null,
    status,
    approved,
    approvalFlags: uniqueSortedFlags(flags),
    seo: raw.seo && typeof raw.seo === "object" ? raw.seo : {},
  };
}

function normalizePage(raw, key) {
  const approved = raw.approved === true;
  const status = approved && raw.status === "published" ? "published" : "draft";
  const flags = Array.isArray(raw.approvalFlags) ? [...raw.approvalFlags] : [];
  if (!approved || status !== "published") {
    flags.push("unapproved-draft");
  }
  return {
    ...raw,
    key,
    status,
    approved,
    approvalFlags: uniqueSortedFlags(flags),
  };
}

function normalizeSettings(raw) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const approved = raw.approved === true;
  const status = approved && raw.status === "published" ? "published" : "draft";
  const flags = Array.isArray(raw.approvalFlags) ? [...raw.approvalFlags] : [];
  if (!approved || status !== "published") {
    flags.push("unapproved-draft");
  }
  return {
    ...raw,
    status,
    approved,
    approvalFlags: uniqueSortedFlags(flags),
  };
}

export function mediaFileExistsCaseExact(mediaRoot, src) {
  if (!mediaRoot || !fs.existsSync(mediaRoot)) {
    return false;
  }
  if (typeof src !== "string" || !src.startsWith("/media/")) {
    return false;
  }
  const relativePath = src.slice("/media/".length);
  if (!relativePath || relativePath.includes("\\") || relativePath.includes("..")) {
    return false;
  }
  const segments = relativePath.split("/").filter(Boolean);
  let currentDir = mediaRoot;
  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];
    if (!fs.existsSync(currentDir)) {
      return false;
    }
    const entries = fs.readdirSync(currentDir);
    if (!entries.includes(segment)) {
      return false;
    }
    currentDir = path.join(currentDir, segment);
  }
  return fs.statSync(currentDir).isFile() && fs.statSync(currentDir).size > 0;
}

function isStageEligible(record, stage) {
  if (!record) {
    return false;
  }
  if (stage === "preview") {
    return true;
  }
  if (record.approved !== true || record.status !== "published") {
    return false;
  }
  return !record.approvalFlags.some((flag) => BLOCKING_PUBLISH_FLAGS.has(flag));
}

function createEmptyTarget(stage) {
  return {
    schemaVersion: 1,
    datasetStage: stage,
    updatedAt: new Date().toISOString(),
    settings: null,
    pages: {},
    categories: [],
    products: [],
    posts: [],
  };
}

function mergeArrayById({ existingItems, incomingItems, sortCompare }) {
  const existingById = new Map(existingItems.map((item) => [item.id, item]));
  const incomingIds = new Set(incomingItems.map((item) => item.id));
  const merged = [];
  let created = 0;
  let updated = 0;
  let unchanged = 0;
  let preservedUnrelated = 0;

  for (const existingItem of existingItems) {
    if (!incomingIds.has(existingItem.id)) {
      merged.push(existingItem);
      preservedUnrelated += 1;
    }
  }

  for (const incomingItem of incomingItems) {
    const previous = existingById.get(incomingItem.id);
    if (!previous) {
      merged.push(incomingItem);
      created += 1;
    } else if (canonicalJson(previous) === canonicalJson(incomingItem)) {
      merged.push(previous);
      unchanged += 1;
    } else {
      merged.push(incomingItem);
      updated += 1;
    }
  }

  merged.sort(sortCompare);

  return {
    items: merged,
    stats: {
      created,
      updated,
      unchanged,
      preservedUnrelated,
      deleted: 0,
      total: merged.length,
    },
  };
}

function mergePages({ existingPages, incomingPages }) {
  const merged = {};
  let created = 0;
  let updated = 0;
  let unchanged = 0;
  let preservedUnrelated = 0;

  for (const key of Object.keys(existingPages)) {
    if (!(key in incomingPages)) {
      merged[key] = existingPages[key];
      preservedUnrelated += 1;
    }
  }

  for (const [key, page] of Object.entries(incomingPages)) {
    const previous = existingPages[key];
    if (!previous) {
      merged[key] = page;
      created += 1;
    } else if (canonicalJson(previous) === canonicalJson(page)) {
      merged[key] = previous;
      unchanged += 1;
    } else {
      merged[key] = page;
      updated += 1;
    }
  }

  const ordered = {};
  for (const key of Object.keys(merged).sort()) {
    ordered[key] = merged[key];
  }

  return {
    pages: ordered,
    stats: {
      created,
      updated,
      unchanged,
      preservedUnrelated,
      deleted: 0,
      total: Object.keys(ordered).length,
    },
  };
}

function mergeSettings({ existingSettings, incomingSettings }) {
  if (!incomingSettings) {
    return {
      settings: existingSettings,
      stats: {
        created: 0,
        updated: 0,
        unchanged: 0,
        preservedUnrelated: existingSettings ? 1 : 0,
        deleted: 0,
        total: existingSettings ? 1 : 0,
      },
    };
  }
  if (!existingSettings) {
    return {
      settings: incomingSettings,
      stats: {
        created: 1,
        updated: 0,
        unchanged: 0,
        preservedUnrelated: 0,
        deleted: 0,
        total: 1,
      },
    };
  }
  if (canonicalJson(existingSettings) === canonicalJson(incomingSettings)) {
    return {
      settings: existingSettings,
      stats: {
        created: 0,
        updated: 0,
        unchanged: 1,
        preservedUnrelated: 0,
        deleted: 0,
        total: 1,
      },
    };
  }
  return {
    settings: incomingSettings,
    stats: {
      created: 0,
      updated: 1,
      unchanged: 0,
      preservedUnrelated: 0,
      deleted: 0,
      total: 1,
    },
  };
}

function writeFileAtomically(targetFile, content) {
  fs.mkdirSync(path.dirname(targetFile), { recursive: true });
  const tempFile = `${targetFile}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempFile, content, "utf8");
  fs.renameSync(tempFile, targetFile);
}

function buildMissingMediaReport({ bundle, mediaRoot }) {
  const references = collectMediaReferences(bundle);
  const missingFilesOnDisk = [];
  const flaggedMedia = [];
  const seenMissing = new Set();
  const seenFlagged = new Set();

  for (const reference of references) {
    if (mediaRoot && !mediaFileExistsCaseExact(mediaRoot, reference.src)) {
      const key = `${reference.ownerType}:${reference.ownerId}:${reference.src}`;
      if (!seenMissing.has(key)) {
        seenMissing.add(key);
        missingFilesOnDisk.push({
          ownerType: reference.ownerType,
          ownerId: reference.ownerId,
          fieldPath: reference.fieldPath,
          src: reference.src,
        });
      }
    }
    const knownIssue = KNOWN_FLAGGED_MEDIA.get(reference.src);
    if (knownIssue) {
      const flagKey = `${reference.ownerType}:${reference.ownerId}:${reference.src}`;
      if (!seenFlagged.has(flagKey)) {
        seenFlagged.add(flagKey);
        flaggedMedia.push({
          ownerType: reference.ownerType,
          ownerId: reference.ownerId,
          src: reference.src,
          issue: knownIssue,
        });
      }
    }
  }

  const productsMissingPrimaryImage = bundle.products
    .filter((product) => !product.thumbnail && !product.featuredImage)
    .map((product) => ({
      id: product.id,
      name: product.name,
      legacyPath: product.legacyPath,
      categorySlug: product.categorySlug,
      imageStatus: product.imageStatus,
    }));

  const productsThumbnailOnly = bundle.products
    .filter((product) => Boolean(product.thumbnail) && !product.featuredImage)
    .map((product) => ({
      id: product.id,
      name: product.name,
      legacyPath: product.legacyPath,
      src: product.thumbnail.src,
      width: product.thumbnail.width,
      height: product.thumbnail.height,
    }));

  const productsMissingVariantImageIds = bundle.products
    .filter(
      (product) =>
        product.types.length > 0 && product.types.every((item) => !item.image)
    )
    .map((product) => product.id);

  const postsMissingCover = bundle.posts
    .filter((post) => !post.cover)
    .map((post) => ({
      id: post.id,
      slug: post.slug,
      title: post.title,
    }));

  return {
    totalMediaReferencesChecked: references.length,
    missingFilesOnDisk,
    productsMissingPrimaryImageCount: productsMissingPrimaryImage.length,
    productsMissingPrimaryImage,
    productsThumbnailOnlyCount: productsThumbnailOnly.length,
    productsThumbnailOnly,
    productsMissingVariantImages: {
      count: productsMissingVariantImageIds.length,
      ids: productsMissingVariantImageIds,
    },
    postsMissingCoverCount: postsMissingCover.length,
    postsMissingCover,
    flaggedMediaCount: flaggedMedia.length,
    flaggedMedia,
  };
}

function collectUnresolvedRecords({ bundle, stage }) {
  const unresolved = [];

  if (bundle.settings && bundle.settings.approvalFlags.length > 0) {
    unresolved.push({
      type: "settings",
      id: "settings",
      withheldFromStage: !isStageEligible(bundle.settings, stage),
      flags: bundle.settings.approvalFlags,
    });
  }

  for (const [key, page] of Object.entries(bundle.pages)) {
    if (page.approvalFlags.length > 0) {
      unresolved.push({
        type: "page",
        id: key,
        withheldFromStage: !isStageEligible(page, stage),
        flags: page.approvalFlags,
      });
    }
  }

  for (const category of bundle.categories) {
    if (category.approvalFlags.length > 0) {
      unresolved.push({
        type: "category",
        id: category.id,
        slug: category.slug,
        name: category.name,
        withheldFromStage: !isStageEligible(category, stage),
        flags: category.approvalFlags,
      });
    }
  }

  for (const product of bundle.products) {
    if (product.approvalFlags.length > 0) {
      unresolved.push({
        type: "product",
        id: product.id,
        legacyPath: product.legacyPath,
        name: product.name,
        withheldFromStage: !isStageEligible(product, stage),
        flags: product.approvalFlags,
      });
    }
  }

  for (const post of bundle.posts) {
    if (post.approvalFlags.length > 0) {
      unresolved.push({
        type: "post",
        id: post.id,
        slug: post.slug,
        title: post.title,
        withheldFromStage: !isStageEligible(post, stage),
        flags: post.approvalFlags,
      });
    }
  }

  return unresolved;
}

function detectDuplicatesAndCategoryErrors({
  incomingBundle,
  existingTarget,
  stage,
}) {
  const duplicateErrors = [];
  const categoryErrors = [];

  const seenCategoryIds = new Map();
  const seenCategorySlugs = new Map();
  const seenCategoryPaths = new Map();

  for (const category of incomingBundle.categories) {
    if (seenCategoryIds.has(category.id)) {
      duplicateErrors.push({
        code: "DUPLICATE_CONFLICT",
        type: "category",
        id: category.id,
        field: "id",
        message: `Duplicate incoming category id "${category.id}"`,
      });
    } else {
      seenCategoryIds.set(category.id, category);
    }

    if (seenCategorySlugs.has(category.slug)) {
      duplicateErrors.push({
        code: "DUPLICATE_CONFLICT",
        type: "category",
        id: category.id,
        field: "slug",
        message: `Duplicate incoming category slug "${category.slug}"`,
      });
    } else {
      seenCategorySlugs.set(category.slug, category);
    }

    if (seenCategoryPaths.has(category.legacyPath)) {
      duplicateErrors.push({
        code: "DUPLICATE_CONFLICT",
        type: "category",
        id: category.id,
        field: "legacyPath",
        message: `Duplicate incoming category legacyPath "${category.legacyPath}"`,
      });
    } else {
      seenCategoryPaths.set(category.legacyPath, category);
    }

    for (const existing of existingTarget.categories) {
      if (existing.id !== category.id && existing.slug === category.slug) {
        duplicateErrors.push({
          code: "DUPLICATE_CONFLICT",
          type: "category",
          id: category.id,
          field: "slug",
          message: `Category slug "${category.slug}" collides with existing id "${existing.id}"`,
        });
      }
      if (existing.id !== category.id && existing.legacyPath === category.legacyPath) {
        duplicateErrors.push({
          code: "DUPLICATE_CONFLICT",
          type: "category",
          id: category.id,
          field: "legacyPath",
          message: `Category legacyPath "${category.legacyPath}" collides with existing id "${existing.id}"`,
        });
      }
    }
  }

  const seenProductIds = new Map();
  const seenProductPaths = new Map();

  for (const product of incomingBundle.products) {
    if (seenProductIds.has(product.id)) {
      duplicateErrors.push({
        code: "DUPLICATE_CONFLICT",
        type: "product",
        id: product.id,
        field: "id",
        message: `Duplicate incoming product id "${product.id}"`,
      });
    } else {
      seenProductIds.set(product.id, product);
    }

    if (seenProductPaths.has(product.legacyPath)) {
      duplicateErrors.push({
        code: "DUPLICATE_CONFLICT",
        type: "product",
        id: product.id,
        field: "legacyPath",
        message: `Duplicate incoming product legacyPath "${product.legacyPath}"`,
      });
    } else {
      seenProductPaths.set(product.legacyPath, product);
    }

    for (const existing of existingTarget.products) {
      if (existing.id !== product.id && existing.legacyPath === product.legacyPath) {
        duplicateErrors.push({
          code: "DUPLICATE_CONFLICT",
          type: "product",
          id: product.id,
          field: "legacyPath",
          message: `Product legacyPath "${product.legacyPath}" collides with existing id "${existing.id}"`,
        });
      }
    }
  }

  const seenPostIds = new Map();
  const seenPostSlugs = new Map();
  const seenPostPaths = new Map();

  for (const post of incomingBundle.posts) {
    if (seenPostIds.has(post.id)) {
      duplicateErrors.push({
        code: "DUPLICATE_CONFLICT",
        type: "post",
        id: post.id,
        field: "id",
        message: `Duplicate incoming post id "${post.id}"`,
      });
    } else {
      seenPostIds.set(post.id, post);
    }

    if (seenPostSlugs.has(post.slug)) {
      duplicateErrors.push({
        code: "DUPLICATE_CONFLICT",
        type: "post",
        id: post.id,
        field: "slug",
        message: `Duplicate incoming post slug "${post.slug}"`,
      });
    } else {
      seenPostSlugs.set(post.slug, post);
    }

    if (seenPostPaths.has(post.legacyPath)) {
      duplicateErrors.push({
        code: "DUPLICATE_CONFLICT",
        type: "post",
        id: post.id,
        field: "legacyPath",
        message: `Duplicate incoming post legacyPath "${post.legacyPath}"`,
      });
    } else {
      seenPostPaths.set(post.legacyPath, post);
    }

    for (const existing of existingTarget.posts) {
      if (existing.id !== post.id && existing.slug === post.slug) {
        duplicateErrors.push({
          code: "DUPLICATE_CONFLICT",
          type: "post",
          id: post.id,
          field: "slug",
          message: `Post slug "${post.slug}" collides with existing id "${existing.id}"`,
        });
      }
      if (existing.id !== post.id && existing.legacyPath === post.legacyPath) {
        duplicateErrors.push({
          code: "DUPLICATE_CONFLICT",
          type: "post",
          id: post.id,
          field: "legacyPath",
          message: `Post legacyPath "${post.legacyPath}" collides with existing id "${existing.id}"`,
        });
      }
    }
  }

  const allKnownCategorySlugs = new Set([
    ...existingTarget.categories.map((item) => item.slug),
    ...incomingBundle.categories.map((item) => item.slug),
  ]);
  const approvedStageCategorySlugs = new Set([
    ...existingTarget.categories.map((item) => item.slug),
    ...incomingBundle.categories
      .filter((item) => isStageEligible(item, stage))
      .map((item) => item.slug),
  ]);

  for (const product of incomingBundle.products) {
    if (!allKnownCategorySlugs.has(product.categorySlug)) {
      categoryErrors.push({
        code: "UNKNOWN_CATEGORY",
        type: "product",
        id: product.id,
        categorySlug: product.categorySlug,
        message: `Product "${product.id}" references unknown category "${product.categorySlug}"`,
      });
      continue;
    }
    if (
      stage === "approved" &&
      isStageEligible(product, stage) &&
      !approvedStageCategorySlugs.has(product.categorySlug)
    ) {
      categoryErrors.push({
        code: "UNAPPROVED_CATEGORY",
        type: "product",
        id: product.id,
        categorySlug: product.categorySlug,
        message: `Approved product "${product.id}" references unapproved category "${product.categorySlug}"`,
      });
    }
  }

  return { duplicateErrors, categoryErrors };
}

export function runCatalogueImport({
  sourcePath = DEFAULT_SOURCE_PATH,
  targetFile = null,
  stage = "approved",
  apply = false,
  mediaRoot = DEFAULT_MEDIA_ROOT,
} = {}) {
  if (!ALLOWED_STAGES.has(stage)) {
    const error = new Error(`Invalid import stage: ${stage}`);
    error.code = "INVALID_STAGE";
    throw error;
  }

  assertNotHttrackDump(sourcePath);

  const resolvedTargetFile =
    targetFile ||
    (stage === "preview" ? DEFAULT_PREVIEW_TARGET : DEFAULT_APPROVED_TARGET);

  const rawBundle = loadSourceBundle(sourcePath);
  const incomingBundle = {
    settings: normalizeSettings(rawBundle.settings),
    pages: {},
    categories: rawBundle.categories.map((item, index) => normalizeCategory(item, index)),
    products: rawBundle.products.map((item, index) => normalizeProduct(item, index)),
    posts: rawBundle.posts.map((item) => normalizePost(item)),
  };
  for (const [key, page] of Object.entries(rawBundle.pages)) {
    incomingBundle.pages[key] = normalizePage(page, key);
  }

  const schemaErrors = [];
  if (incomingBundle.settings) {
    schemaErrors.push(...validateSettingsRecord(incomingBundle.settings));
  }
  for (const [key, page] of Object.entries(incomingBundle.pages)) {
    schemaErrors.push(...validatePageRecord(page, key));
  }
  incomingBundle.categories.forEach((category, index) => {
    schemaErrors.push(...validateCategoryRecord(category, index));
  });
  incomingBundle.products.forEach((product, index) => {
    schemaErrors.push(...validateProductRecord(product, index));
  });
  incomingBundle.posts.forEach((post, index) => {
    schemaErrors.push(...validatePostRecord(post, index));
  });

  const targetExists = fs.existsSync(resolvedTargetFile);
  const existingTarget = targetExists
    ? readJsonFile(resolvedTargetFile)
    : createEmptyTarget(stage);

  if (existingTarget.datasetStage !== stage) {
    const error = new Error(
      `Target file datasetStage "${existingTarget.datasetStage}" does not match requested stage "${stage}"`
    );
    error.code = "STAGE_MISMATCH";
    throw error;
  }

  const { duplicateErrors, categoryErrors } = detectDuplicatesAndCategoryErrors({
    incomingBundle,
    existingTarget,
    stage,
  });

  const missingMediaReport = buildMissingMediaReport({
    bundle: incomingBundle,
    mediaRoot,
  });

  const mediaErrors = missingMediaReport.missingFilesOnDisk.map((item) => ({
    code: "MISSING_MEDIA_FILE",
    ...item,
    message: `Referenced media file not found on disk (case-sensitive): ${item.src}`,
  }));

  const fatalErrors = [
    ...schemaErrors.map((err) => ({ code: "SCHEMA_ERROR", ...err })),
    ...duplicateErrors,
    ...categoryErrors,
    ...mediaErrors,
  ];

  const eligibleSettings = isStageEligible(incomingBundle.settings, stage)
    ? incomingBundle.settings
    : null;
  const eligiblePages = {};
  let withheldPages = 0;
  for (const [key, page] of Object.entries(incomingBundle.pages)) {
    if (isStageEligible(page, stage)) {
      eligiblePages[key] = page;
    } else {
      withheldPages += 1;
    }
  }
  const eligibleCategories = incomingBundle.categories.filter((item) =>
    isStageEligible(item, stage)
  );
  const eligibleProducts = incomingBundle.products.filter((item) =>
    isStageEligible(item, stage)
  );
  const eligiblePosts = incomingBundle.posts.filter((item) =>
    isStageEligible(item, stage)
  );

  const productCountByCategory = new Map();
  const mergedProductsPreview = mergeArrayById({
    existingItems: existingTarget.products,
    incomingItems: eligibleProducts,
    sortCompare: (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id),
  });
  for (const product of mergedProductsPreview.items) {
    productCountByCategory.set(
      product.categorySlug,
      (productCountByCategory.get(product.categorySlug) || 0) + 1
    );
  }

  const eligibleCategoriesWithCounts = eligibleCategories.map((category) => ({
    ...category,
    productCount: productCountByCategory.get(category.slug) || 0,
  }));

  const mergedCategories = mergeArrayById({
    existingItems: existingTarget.categories,
    incomingItems: eligibleCategoriesWithCounts,
    sortCompare: (a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug),
  });
  mergedCategories.items = mergedCategories.items.map((category) => {
    const recalculated = productCountByCategory.get(category.slug) || 0;
    if (category.productCount === recalculated) {
      return category;
    }
    return {
      ...category,
      productCount: recalculated,
    };
  });

  const mergedPosts = mergeArrayById({
    existingItems: existingTarget.posts,
    incomingItems: eligiblePosts,
    sortCompare: (a, b) => a.id.localeCompare(b.id),
  });
  const mergedPages = mergePages({
    existingPages: existingTarget.pages,
    incomingPages: eligiblePages,
  });
  const mergedSettings = mergeSettings({
    existingSettings: existingTarget.settings,
    incomingSettings: eligibleSettings,
  });

  const totalCreated =
    mergedSettings.stats.created +
    mergedPages.stats.created +
    mergedCategories.stats.created +
    mergedProductsPreview.stats.created +
    mergedPosts.stats.created;
  const totalUpdated =
    mergedSettings.stats.updated +
    mergedPages.stats.updated +
    mergedCategories.stats.updated +
    mergedProductsPreview.stats.updated +
    mergedPosts.stats.updated;

  const hasChanges = !targetExists || totalCreated > 0 || totalUpdated > 0;
  const nextDocument = {
    schemaVersion: 1,
    datasetStage: stage,
    updatedAt: hasChanges ? new Date().toISOString() : existingTarget.updatedAt,
    settings: mergedSettings.settings,
    pages: mergedPages.pages,
    categories: mergedCategories.items,
    products: mergedProductsPreview.items,
    posts: mergedPosts.items,
  };

  if (fatalErrors.length === 0) {
    const outputValidationErrors = validateCatalogueDocument(nextDocument, {
      expectedStage: stage,
    });
    for (const err of outputValidationErrors) {
      fatalErrors.push({ code: "OUTPUT_VALIDATION_ERROR", ...err });
    }
  }

  let wroteTarget = false;
  if (apply && fatalErrors.length === 0 && hasChanges) {
    writeFileAtomically(
      resolvedTargetFile,
      `${JSON.stringify(nextDocument, null, 2)}\n`
    );
    wroteTarget = true;
  }

  const unresolvedRecords = collectUnresolvedRecords({
    bundle: incomingBundle,
    stage,
  });

  const withheldUnapproved = {
    settings: incomingBundle.settings && !eligibleSettings ? 1 : 0,
    pages: withheldPages,
    categories: incomingBundle.categories.length - eligibleCategories.length,
    products: incomingBundle.products.length - eligibleProducts.length,
    posts: incomingBundle.posts.length - eligiblePosts.length,
  };

  return {
    ok: fatalErrors.length === 0,
    mode: apply ? "apply" : "dry-run",
    stage,
    sourcePath,
    targetFile: resolvedTargetFile,
    wroteTarget,
    sourceCounts: {
      settings: incomingBundle.settings ? 1 : 0,
      pages: Object.keys(incomingBundle.pages).length,
      categories: incomingBundle.categories.length,
      products: incomingBundle.products.length,
      posts: incomingBundle.posts.length,
    },
    operations: {
      settings: mergedSettings.stats,
      pages: mergedPages.stats,
      categories: mergedCategories.stats,
      products: mergedProductsPreview.stats,
      posts: mergedPosts.stats,
    },
    withheldUnapproved,
    fatalErrors,
    duplicateErrors,
    categoryErrors,
    unresolvedCount: unresolvedRecords.length,
    unresolvedRecords,
    missingMediaReport,
  };
}
