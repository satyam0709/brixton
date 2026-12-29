export const ALLOWED_STAGES = new Set(["approved", "preview"]);
export const ALLOWED_RECORD_STATUSES = new Set(["draft", "published"]);
export const BLOCKING_PUBLISH_FLAGS = new Set([
  "provisional-name",
  "missing-detail-html",
]);

const STABLE_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,99}$/i;
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,160}$/;
const CANONICAL_PATH_PATTERN = /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*\/)?$/i;
const WINDOWS_DRIVE_PATTERN = /^[a-zA-Z]:/;

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isPositiveInteger(value) {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isIsoTimestampOrNull(value) {
  if (value === null || value === undefined) {
    return true;
  }
  if (typeof value !== "string" || value.trim() === "") {
    return false;
  }
  const parsed = Date.parse(value);
  return !Number.isNaN(parsed);
}

export function isValidLegacyPath(value) {
  if (typeof value !== "string") {
    return false;
  }
  return CANONICAL_PATH_PATTERN.test(value);
}

export function validateImageObject(image, fieldPath, errors) {
  if (image === null || image === undefined) {
    return;
  }
  if (!isPlainObject(image)) {
    errors.push({ field: fieldPath, message: "must be an image object or null" });
    return;
  }
  if (!isNonEmptyString(image.src)) {
    errors.push({ field: `${fieldPath}.src`, message: "must be a non-empty string" });
  } else {
    const src = image.src.trim();
    if (src.includes("\\") || WINDOWS_DRIVE_PATTERN.test(src) || src.includes("..")) {
      errors.push({
        field: `${fieldPath}.src`,
        message: "must not contain backslashes, traversal segments, or local drive paths",
      });
    } else if (!src.startsWith("/media/")) {
      errors.push({
        field: `${fieldPath}.src`,
        message: "must start with /media/",
      });
    }
  }
  if (typeof image.alt !== "string") {
    errors.push({ field: `${fieldPath}.alt`, message: "must be a string" });
  }
  if (!isPositiveInteger(image.width)) {
    errors.push({ field: `${fieldPath}.width`, message: "must be a positive integer" });
  }
  if (!isPositiveInteger(image.height)) {
    errors.push({ field: `${fieldPath}.height`, message: "must be a positive integer" });
  }
}

function validatePublicationFields(record, fieldPath, errors) {
  if (!ALLOWED_RECORD_STATUSES.has(record.status)) {
    errors.push({
      field: `${fieldPath}.status`,
      message: 'must be "draft" or "published"',
    });
  }
  if (typeof record.approved !== "boolean") {
    errors.push({
      field: `${fieldPath}.approved`,
      message: "must be a boolean",
    });
  }
  if (record.approvalFlags !== undefined) {
    if (
      !Array.isArray(record.approvalFlags) ||
      !record.approvalFlags.every((flag) => typeof flag === "string" && flag.length > 0)
    ) {
      errors.push({
        field: `${fieldPath}.approvalFlags`,
        message: "must be an array of non-empty strings",
      });
    }
  }
  if (record.status === "published") {
    if (record.approved !== true) {
      errors.push({
        field: `${fieldPath}.approved`,
        message: "must be true when status is published",
      });
    }
    const flags = Array.isArray(record.approvalFlags) ? record.approvalFlags : [];
    for (const flag of flags) {
      if (BLOCKING_PUBLISH_FLAGS.has(flag)) {
        errors.push({
          field: `${fieldPath}.approvalFlags`,
          message: `cannot publish record with blocking flag "${flag}"`,
        });
      }
    }
  }
}

export function validateCategoryRecord(category, index = 0) {
  const errors = [];
  const prefix = `categories[${index}]`;
  if (!isPlainObject(category)) {
    return [{ field: prefix, message: "must be an object" }];
  }
  if (!isNonEmptyString(category.id) || !STABLE_ID_PATTERN.test(category.id)) {
    errors.push({ field: `${prefix}.id`, message: "must be a stable identifier" });
  }
  if (!isNonEmptyString(category.name)) {
    errors.push({ field: `${prefix}.name`, message: "must be a non-empty string" });
  }
  if (!isNonEmptyString(category.slug) || !SLUG_PATTERN.test(category.slug)) {
    errors.push({ field: `${prefix}.slug`, message: "must be a valid slug" });
  }
  if (!isValidLegacyPath(category.legacyPath)) {
    errors.push({
      field: `${prefix}.legacyPath`,
      message: "must start and end with a slash",
    });
  }
  if (!isPositiveInteger(category.sortOrder)) {
    errors.push({ field: `${prefix}.sortOrder`, message: "must be a positive integer" });
  }
  validateImageObject(category.image ?? null, `${prefix}.image`, errors);
  validatePublicationFields(category, prefix, errors);
  return errors;
}

export function validateProductRecord(product, index = 0) {
  const errors = [];
  const prefix = `products[${index}]`;
  if (!isPlainObject(product)) {
    return [{ field: prefix, message: "must be an object" }];
  }
  if (!isNonEmptyString(product.id) || !STABLE_ID_PATTERN.test(product.id)) {
    errors.push({ field: `${prefix}.id`, message: "must be a stable identifier" });
  }
  if (!isNonEmptyString(product.slug) || !SLUG_PATTERN.test(product.slug)) {
    errors.push({ field: `${prefix}.slug`, message: "must be a valid slug" });
  }
  if (!isValidLegacyPath(product.legacyPath)) {
    errors.push({
      field: `${prefix}.legacyPath`,
      message: "must start and end with a slash",
    });
  }
  if (!isNonEmptyString(product.categorySlug) || !SLUG_PATTERN.test(product.categorySlug)) {
    errors.push({ field: `${prefix}.categorySlug`, message: "must be a valid category slug" });
  }
  if (!isNonEmptyString(product.name)) {
    errors.push({ field: `${prefix}.name`, message: "must be a non-empty string" });
  }
  if (!isPositiveInteger(product.sortOrder)) {
    errors.push({ field: `${prefix}.sortOrder`, message: "must be a positive integer" });
  }
  validateImageObject(product.thumbnail ?? null, `${prefix}.thumbnail`, errors);
  validateImageObject(product.featuredImage ?? null, `${prefix}.featuredImage`, errors);
  if (typeof product.overview !== "string") {
    errors.push({ field: `${prefix}.overview`, message: "must be a string" });
  }
  if (!Array.isArray(product.types)) {
    errors.push({ field: `${prefix}.types`, message: "must be an array" });
  } else {
    product.types.forEach((typeItem, typeIndex) => {
      const typePrefix = `${prefix}.types[${typeIndex}]`;
      if (!isPlainObject(typeItem)) {
        errors.push({ field: typePrefix, message: "must be an object" });
        return;
      }
      if (!isNonEmptyString(typeItem.name)) {
        errors.push({ field: `${typePrefix}.name`, message: "must be a non-empty string" });
      }
      if (typeof typeItem.description !== "string") {
        errors.push({ field: `${typePrefix}.description`, message: "must be a string" });
      }
      validateImageObject(typeItem.image ?? null, `${typePrefix}.image`, errors);
    });
  }
  if (!Array.isArray(product.sections)) {
    errors.push({ field: `${prefix}.sections`, message: "must be an array" });
  } else {
    product.sections.forEach((section, sectionIndex) => {
      const sectionPrefix = `${prefix}.sections[${sectionIndex}]`;
      if (!isPlainObject(section)) {
        errors.push({ field: sectionPrefix, message: "must be an object" });
        return;
      }
      if (!isNonEmptyString(section.heading)) {
        errors.push({ field: `${sectionPrefix}.heading`, message: "must be a non-empty string" });
      }
      const hasItems = Array.isArray(section.items);
      const hasParagraphs = Array.isArray(section.paragraphs);
      if (!hasItems && !hasParagraphs) {
        errors.push({
          field: sectionPrefix,
          message: "must include items or paragraphs array",
        });
      }
    });
  }
  if (product.seo !== undefined && !isPlainObject(product.seo)) {
    errors.push({ field: `${prefix}.seo`, message: "must be an object" });
  }
  validatePublicationFields(product, prefix, errors);
  return errors;
}

export function validatePostRecord(post, index = 0) {
  const errors = [];
  const prefix = `posts[${index}]`;
  if (!isPlainObject(post)) {
    return [{ field: prefix, message: "must be an object" }];
  }
  if (!isNonEmptyString(post.id) || !STABLE_ID_PATTERN.test(post.id)) {
    errors.push({ field: `${prefix}.id`, message: "must be a stable identifier" });
  }
  if (!isNonEmptyString(post.title)) {
    errors.push({ field: `${prefix}.title`, message: "must be a non-empty string" });
  }
  if (!isNonEmptyString(post.slug) || !SLUG_PATTERN.test(post.slug)) {
    errors.push({ field: `${prefix}.slug`, message: "must be a valid slug" });
  }
  if (!isValidLegacyPath(post.legacyPath)) {
    errors.push({
      field: `${prefix}.legacyPath`,
      message: "must start and end with a slash",
    });
  }
  validateImageObject(post.cover ?? null, `${prefix}.cover`, errors);
  if (typeof post.excerpt !== "string") {
    errors.push({ field: `${prefix}.excerpt`, message: "must be a string" });
  }
  if (!Array.isArray(post.bodyBlocks)) {
    errors.push({ field: `${prefix}.bodyBlocks`, message: "must be an array" });
  } else {
    post.bodyBlocks.forEach((block, blockIndex) => {
      if (!isPlainObject(block) || !isNonEmptyString(block.tag) || typeof block.text !== "string") {
        errors.push({
          field: `${prefix}.bodyBlocks[${blockIndex}]`,
          message: "must include tag and text strings",
        });
      }
    });
  }
  if (!isIsoTimestampOrNull(post.publishedAt)) {
    errors.push({
      field: `${prefix}.publishedAt`,
      message: "must be an ISO timestamp string or null",
    });
  }
  if (post.seo !== undefined && !isPlainObject(post.seo)) {
    errors.push({ field: `${prefix}.seo`, message: "must be an object" });
  }
  validatePublicationFields(post, prefix, errors);
  return errors;
}

export function validatePageRecord(page, key) {
  const errors = [];
  const prefix = `pages.${key}`;
  if (!isPlainObject(page)) {
    return [{ field: prefix, message: "must be an object" }];
  }
  if (!isNonEmptyString(page.key) || page.key !== key) {
    errors.push({ field: `${prefix}.key`, message: `must equal "${key}"` });
  }
  if (!isNonEmptyString(page.title)) {
    errors.push({ field: `${prefix}.title`, message: "must be a non-empty string" });
  }
  if (page.sections !== undefined && !Array.isArray(page.sections)) {
    errors.push({ field: `${prefix}.sections`, message: "must be an array" });
  }
  if (page.seo !== undefined && !isPlainObject(page.seo)) {
    errors.push({ field: `${prefix}.seo`, message: "must be an object" });
  }
  validatePublicationFields(page, prefix, errors);
  return errors;
}

export function validateSettingsRecord(settings) {
  if (settings === null) {
    return [];
  }
  const errors = [];
  if (!isPlainObject(settings)) {
    return [{ field: "settings", message: "must be an object or null" }];
  }
  if (!isNonEmptyString(settings.brandName)) {
    errors.push({ field: "settings.brandName", message: "must be a non-empty string" });
  }
  if (isPlainObject(settings.logos)) {
    if (settings.logos.light !== undefined) {
      validateImageObject(settings.logos.light, "settings.logos.light", errors);
    }
    if (settings.logos.dark !== undefined) {
      validateImageObject(settings.logos.dark, "settings.logos.dark", errors);
    }
  }
  if (!isPlainObject(settings.contact)) {
    errors.push({ field: "settings.contact", message: "must be an object" });
  }
  if (!Array.isArray(settings.navigation)) {
    errors.push({ field: "settings.navigation", message: "must be an array" });
  }
  if (!isPlainObject(settings.footer)) {
    errors.push({ field: "settings.footer", message: "must be an object" });
  }
  validatePublicationFields(settings, "settings", errors);
  return errors;
}

export function collectMediaReferences(catalogue) {
  const references = [];

  function visit(value, ownerType, ownerId, fieldPath) {
    if (value === null || value === undefined) {
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => visit(item, ownerType, ownerId, `${fieldPath}[${index}]`));
      return;
    }
    if (typeof value !== "object") {
      return;
    }
    if (
      typeof value.src === "string" &&
      typeof value.width === "number" &&
      typeof value.height === "number" &&
      typeof value.alt === "string"
    ) {
      references.push({
        ownerType,
        ownerId,
        fieldPath,
        src: value.src,
        width: value.width,
        height: value.height,
        alt: value.alt,
      });
      return;
    }
    for (const [key, nested] of Object.entries(value)) {
      visit(nested, ownerType, ownerId, `${fieldPath}.${key}`);
    }
  }

  if (catalogue.settings) {
    visit(catalogue.settings, "settings", "settings", "settings");
  }
  if (isPlainObject(catalogue.pages)) {
    for (const [key, page] of Object.entries(catalogue.pages)) {
      visit(page, "page", key, `pages.${key}`);
    }
  }
  for (const category of catalogue.categories || []) {
    visit(category.image ?? null, "category", category.id, `category:${category.id}.image`);
  }
  for (const product of catalogue.products || []) {
    visit(product.thumbnail ?? null, "product", product.id, `product:${product.id}.thumbnail`);
    visit(
      product.featuredImage ?? null,
      "product",
      product.id,
      `product:${product.id}.featuredImage`
    );
    (product.types || []).forEach((typeItem, index) => {
      visit(
        typeItem.image ?? null,
        "product-type",
        `${product.id}:${index}`,
        `product:${product.id}.types[${index}].image`
      );
    });
  }
  for (const post of catalogue.posts || []) {
    visit(post.cover ?? null, "post", post.id, `post:${post.id}.cover`);
  }

  return references;
}

export function validateCatalogueDocument(document, { expectedStage = null } = {}) {
  const errors = [];
  if (!isPlainObject(document)) {
    return [{ field: "root", message: "catalogue document must be a JSON object" }];
  }
  if (document.schemaVersion !== 1) {
    errors.push({ field: "schemaVersion", message: "must equal 1" });
  }
  if (!ALLOWED_STAGES.has(document.datasetStage)) {
    errors.push({ field: "datasetStage", message: 'must be "approved" or "preview"' });
  }
  if (expectedStage && document.datasetStage !== expectedStage) {
    errors.push({
      field: "datasetStage",
      message: `expected "${expectedStage}", received "${document.datasetStage}"`,
    });
  }
  if (!isIsoTimestampOrNull(document.updatedAt) || !isNonEmptyString(document.updatedAt)) {
    errors.push({ field: "updatedAt", message: "must be an ISO timestamp string" });
  }
  if (!isPlainObject(document.pages)) {
    errors.push({ field: "pages", message: "must be an object" });
  }
  if (!Array.isArray(document.categories)) {
    errors.push({ field: "categories", message: "must be an array" });
  }
  if (!Array.isArray(document.products)) {
    errors.push({ field: "products", message: "must be an array" });
  }
  if (!Array.isArray(document.posts)) {
    errors.push({ field: "posts", message: "must be an array" });
  }

  if (errors.length > 0) {
    return errors;
  }

  errors.push(...validateSettingsRecord(document.settings));

  for (const [key, page] of Object.entries(document.pages)) {
    errors.push(...validatePageRecord(page, key));
  }

  const categoryIds = new Set();
  const categorySlugs = new Set();
  const categoryPaths = new Set();

  document.categories.forEach((category, index) => {
    errors.push(...validateCategoryRecord(category, index));
    if (categoryIds.has(category.id)) {
      errors.push({ field: `categories[${index}].id`, message: `duplicate id "${category.id}"` });
    }
    categoryIds.add(category.id);
    if (categorySlugs.has(category.slug)) {
      errors.push({
        field: `categories[${index}].slug`,
        message: `duplicate slug "${category.slug}"`,
      });
    }
    categorySlugs.add(category.slug);
    if (categoryPaths.has(category.legacyPath)) {
      errors.push({
        field: `categories[${index}].legacyPath`,
        message: `duplicate legacyPath "${category.legacyPath}"`,
      });
    }
    categoryPaths.add(category.legacyPath);
  });

  const productIds = new Set();
  const productPaths = new Set();

  document.products.forEach((product, index) => {
    errors.push(...validateProductRecord(product, index));
    if (productIds.has(product.id)) {
      errors.push({ field: `products[${index}].id`, message: `duplicate id "${product.id}"` });
    }
    productIds.add(product.id);
    if (productPaths.has(product.legacyPath)) {
      errors.push({
        field: `products[${index}].legacyPath`,
        message: `duplicate legacyPath "${product.legacyPath}"`,
      });
    }
    productPaths.add(product.legacyPath);
    if (product.categorySlug && !categorySlugs.has(product.categorySlug)) {
      errors.push({
        field: `products[${index}].categorySlug`,
        message: `references unknown category "${product.categorySlug}"`,
      });
    }
  });

  const postIds = new Set();
  const postSlugs = new Set();
  const postPaths = new Set();

  document.posts.forEach((post, index) => {
    errors.push(...validatePostRecord(post, index));
    if (postIds.has(post.id)) {
      errors.push({ field: `posts[${index}].id`, message: `duplicate id "${post.id}"` });
    }
    postIds.add(post.id);
    if (postSlugs.has(post.slug)) {
      errors.push({ field: `posts[${index}].slug`, message: `duplicate slug "${post.slug}"` });
    }
    postSlugs.add(post.slug);
    if (postPaths.has(post.legacyPath)) {
      errors.push({
        field: `posts[${index}].legacyPath`,
        message: `duplicate legacyPath "${post.legacyPath}"`,
      });
    }
    postPaths.add(post.legacyPath);
  });

  const enforcingApprovedStage =
    expectedStage === "approved" || document.datasetStage === "approved";
  if (enforcingApprovedStage) {
    const assertPublishedRecord = (record, fieldPath) => {
      if (record && (record.approved !== true || record.status !== "published")) {
        errors.push({
          field: fieldPath,
          message: "approved catalogue cannot contain unapproved or draft records",
        });
      }
    };
    if (document.settings) {
      assertPublishedRecord(document.settings, "settings");
    }
    for (const [key, page] of Object.entries(document.pages)) {
      assertPublishedRecord(page, `pages.${key}`);
    }
    document.categories.forEach((category, index) =>
      assertPublishedRecord(category, `categories[${index}]`)
    );
    document.products.forEach((product, index) =>
      assertPublishedRecord(product, `products[${index}]`)
    );
    document.posts.forEach((post, index) =>
      assertPublishedRecord(post, `posts[${index}]`)
    );
  }

  return errors;
}
