import { AppError } from "../../middleware/errors.js";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,99}$/i;
const EMAIL_PATTERN =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
const PHONE_PATTERN = /^[+\d\s()\-]{6,32}$/;
const WINDOWS_DRIVE_PATTERN = /^[a-zA-Z]:/;
const SCRIPT_TAG_PATTERN = /<\s*\/?\s*script\b/i;

export const ALLOWED_CONTENT_STATUSES = new Set(["draft", "published", "archived"]);
export const ALLOWED_PAGE_STATUSES = new Set(["draft", "published"]);
export const ALLOWED_PAGE_KEYS = new Set(["home", "aboutus", "contactus", "blogs"]);
export const ALLOWED_PRODUCT_PREFIXES = new Set(["service", "products"]);
export const ALLOWED_ENQUIRY_STATUSES = new Set([
  "received",
  "in_review",
  "responded",
  "archived",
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

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function throwValidation(fields, message = "Invalid request payload") {
  throw new AppError({
    statusCode: 422,
    code: "VALIDATION_ERROR",
    message,
    fields,
  });
}

function assertObject(body) {
  if (!isPlainObject(body)) {
    throw new AppError({
      statusCode: 400,
      code: "INVALID_PAYLOAD",
      message: "Request body must be a JSON object",
    });
  }
}

function rejectUnsafeMarkupDeep(value, fieldPath, errors) {
  if (typeof value === "string") {
    if (SCRIPT_TAG_PATTERN.test(value) || /^\s*javascript:/i.test(value)) {
      errors.push({ field: fieldPath, message: "must not contain executable scripts or javascript URLs" });
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => rejectUnsafeMarkupDeep(item, `${fieldPath}[${index}]`, errors));
    return;
  }
  if (isPlainObject(value)) {
    for (const [key, nested] of Object.entries(value)) {
      if (key === "__proto__" || key === "constructor" || key === "prototype") {
        errors.push({ field: `${fieldPath}.${key}`, message: "forbidden property name" });
        continue;
      }
      rejectUnsafeMarkupDeep(nested, `${fieldPath}.${key}`, errors);
    }
  }
}

function validateString(raw, field, { required = false, maxLength = 500, errors }) {
  if (raw === undefined || raw === null) {
    if (required) {
      errors.push({ field, message: "is required" });
    }
    return "";
  }
  if (typeof raw !== "string") {
    errors.push({ field, message: "must be a string" });
    return "";
  }
  const trimmed = raw.trim();
  if (!trimmed && required) {
    errors.push({ field, message: "is required" });
    return "";
  }
  if (trimmed.length > maxLength) {
    errors.push({ field, message: `must be at most ${maxLength} characters` });
    return "";
  }
  return trimmed;
}

function validateExpectedVersion(raw, errors, { allowNull = false } = {}) {
  if (allowNull && (raw === null || raw === undefined)) {
    return null;
  }
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 1) {
    errors.push({ field: "expectedVersion", message: "must be a positive integer" });
    return null;
  }
  return raw;
}

function validateImageField(image, field, errors) {
  if (image === undefined || image === null) {
    return null;
  }
  if (!isPlainObject(image)) {
    errors.push({ field, message: "must be an image object or null" });
    return null;
  }
  const src = validateString(image.src, `${field}.src`, { required: true, maxLength: 300, errors });
  if (
    src &&
    (!src.startsWith("/media/") || src.includes("\\") || src.includes("..") || WINDOWS_DRIVE_PATTERN.test(src))
  ) {
    errors.push({ field: `${field}.src`, message: "must be a safe /media/ path" });
  }
  const alt = validateString(image.alt ?? "", `${field}.alt`, { maxLength: 240, errors });
  const width = image.width;
  const height = image.height;
  if (typeof width !== "number" || !Number.isInteger(width) || width < 1 || width > 10000) {
    errors.push({ field: `${field}.width`, message: "must be a positive integer" });
  }
  if (typeof height !== "number" || !Number.isInteger(height) || height < 1 || height > 10000) {
    errors.push({ field: `${field}.height`, message: "must be a positive integer" });
  }
  return { src, alt, width, height };
}

function validateSeoField(seo, errors) {
  if (seo === undefined || seo === null) {
    return {};
  }
  if (!isPlainObject(seo)) {
    errors.push({ field: "seo", message: "must be an object" });
    return {};
  }
  const result = {};
  if (seo.title !== undefined) {
    result.title = validateString(seo.title, "seo.title", { maxLength: 200, errors });
  }
  if (seo.description !== undefined) {
    result.description = validateString(seo.description, "seo.description", { maxLength: 360, errors });
  }
  return result;
}

function validatePositiveSortOrder(raw, fallback, errors) {
  if (raw === undefined || raw === null) {
    return fallback;
  }
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 1 || raw > 100000) {
    errors.push({ field: "sortOrder", message: "must be an integer between 1 and 100000" });
    return fallback;
  }
  return raw;
}

export function normalizePublishedAt(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return null;
  }
  const trimmed = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const iso = `${trimmed}T00:00:00.000Z`;
    if (Number.isNaN(Date.parse(iso))) {
      return undefined;
    }
    return iso;
  }
  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) {
    return undefined;
  }
  return new Date(parsed).toISOString();
}

export function validateIdParam(rawId) {
  const id = String(rawId || "").trim();
  if (!id || !ID_PATTERN.test(id)) {
    throwValidation([{ field: "id", message: "must be a valid identifier" }]);
  }
  return id;
}

export function validateCategoryPayload(body, { isUpdate = false } = {}) {
  assertObject(body);
  const errors = [];
  const allowed = new Set(["name", "slug", "sortOrder", "image", "status", "expectedVersion"]);
  for (const key of Object.keys(body)) {
    if (!allowed.has(key)) {
      errors.push({ field: key, message: "unexpected field" });
    }
  }

  const result = {};
  if (isUpdate) {
    result.expectedVersion = validateExpectedVersion(body.expectedVersion, errors);
  }
  if (!isUpdate || body.name !== undefined) {
    result.name = validateString(body.name, "name", { required: true, maxLength: 140, errors });
  }
  if (!isUpdate || body.slug !== undefined) {
    const slug = validateString(body.slug, "slug", { required: true, maxLength: 160, errors }).toLowerCase();
    if (slug && (!SLUG_PATTERN.test(slug) || RESERVED_ROOT_SLUGS.has(slug))) {
      errors.push({ field: "slug", message: "must be a valid non-reserved lowercase slug" });
    }
    result.slug = slug;
  }
  if (body.sortOrder !== undefined) {
    result.sortOrder = validatePositiveSortOrder(body.sortOrder, 1, errors);
  }
  if (body.image !== undefined) {
    result.image = validateImageField(body.image, "image", errors);
  }
  if (!isUpdate || body.status !== undefined) {
    const status = String(body.status ?? "draft").trim().toLowerCase();
    if (!ALLOWED_CONTENT_STATUSES.has(status)) {
      errors.push({ field: "status", message: 'must be "draft", "published", or "archived"' });
    }
    result.status = status;
  }

  rejectUnsafeMarkupDeep(result, "category", errors);
  if (errors.length > 0) {
    throwValidation(errors);
  }
  return result;
}

export function validateProductPayload(body, { isUpdate = false } = {}) {
  assertObject(body);
  const errors = [];
  const allowed = new Set([
    "name",
    "slug",
    "routePrefix",
    "categorySlug",
    "sortOrder",
    "thumbnail",
    "featuredImage",
    "overview",
    "types",
    "sections",
    "provisionalName",
    "seo",
    "status",
    "expectedVersion",
  ]);
  for (const key of Object.keys(body)) {
    if (!allowed.has(key)) {
      errors.push({ field: key, message: "unexpected field" });
    }
  }

  const result = {};
  if (isUpdate) {
    result.expectedVersion = validateExpectedVersion(body.expectedVersion, errors);
  }
  if (!isUpdate || body.name !== undefined) {
    result.name = validateString(body.name, "name", { required: true, maxLength: 200, errors });
  }
  if (!isUpdate || body.slug !== undefined) {
    const slug = validateString(body.slug, "slug", { required: true, maxLength: 160, errors }).toLowerCase();
    if (slug && !SLUG_PATTERN.test(slug)) {
      errors.push({ field: "slug", message: "must be a valid lowercase slug" });
    }
    result.slug = slug;
  }
  if (!isUpdate || body.routePrefix !== undefined) {
    const routePrefix = String(body.routePrefix ?? "service").trim().toLowerCase();
    if (!ALLOWED_PRODUCT_PREFIXES.has(routePrefix)) {
      errors.push({ field: "routePrefix", message: 'must be "service" or "products"' });
    }
    result.routePrefix = routePrefix;
  }
  if (!isUpdate || body.categorySlug !== undefined) {
    const categorySlug = validateString(body.categorySlug, "categorySlug", {
      required: true,
      maxLength: 160,
      errors,
    }).toLowerCase();
    if (categorySlug && !SLUG_PATTERN.test(categorySlug)) {
      errors.push({ field: "categorySlug", message: "must be a valid lowercase category slug" });
    }
    result.categorySlug = categorySlug;
  }
  if (body.sortOrder !== undefined) {
    result.sortOrder = validatePositiveSortOrder(body.sortOrder, 1, errors);
  }
  if (body.thumbnail !== undefined) {
    result.thumbnail = validateImageField(body.thumbnail, "thumbnail", errors);
  }
  if (body.featuredImage !== undefined) {
    result.featuredImage = validateImageField(body.featuredImage, "featuredImage", errors);
  }
  if (body.overview !== undefined) {
    result.overview = validateString(body.overview, "overview", { maxLength: 10000, errors });
  }
  if (body.provisionalName !== undefined) {
    if (typeof body.provisionalName !== "boolean") {
      errors.push({ field: "provisionalName", message: "must be a boolean" });
    } else {
      result.provisionalName = body.provisionalName;
    }
  }
  if (body.types !== undefined) {
    if (!Array.isArray(body.types) || body.types.length > 50) {
      errors.push({ field: "types", message: "must be an array of at most 50 entries" });
    } else {
      result.types = body.types.map((item, index) => {
        if (!isPlainObject(item)) {
          errors.push({ field: `types[${index}]`, message: "must be an object" });
          return null;
        }
        return {
          name: validateString(item.name, `types[${index}].name`, {
            required: true,
            maxLength: 160,
            errors,
          }),
          description: validateString(item.description ?? "", `types[${index}].description`, {
            maxLength: 2000,
            errors,
          }),
          image: validateImageField(item.image ?? null, `types[${index}].image`, errors),
        };
      });
    }
  }
  if (body.sections !== undefined) {
    if (!Array.isArray(body.sections) || body.sections.length > 30) {
      errors.push({ field: "sections", message: "must be an array of at most 30 entries" });
    } else {
      result.sections = body.sections.map((section, index) => {
        if (!isPlainObject(section)) {
          errors.push({ field: `sections[${index}]`, message: "must be an object" });
          return null;
        }
        const heading = validateString(section.heading, `sections[${index}].heading`, {
          required: true,
          maxLength: 180,
          errors,
        });
        const hasItems = Array.isArray(section.items);
        const hasParagraphs = Array.isArray(section.paragraphs);
        if (!hasItems && !hasParagraphs) {
          errors.push({
            field: `sections[${index}]`,
            message: "must include items or paragraphs array",
          });
          return { heading, items: [] };
        }
        const cleanSection = { heading };
        if (hasItems) {
          cleanSection.items = section.items
            .map((entry, entryIndex) =>
              validateString(entry, `sections[${index}].items[${entryIndex}]`, {
                maxLength: 1000,
                errors,
              })
            )
            .filter(Boolean);
        }
        if (hasParagraphs) {
          cleanSection.paragraphs = section.paragraphs
            .map((entry, entryIndex) =>
              validateString(entry, `sections[${index}].paragraphs[${entryIndex}]`, {
                maxLength: 4000,
                errors,
              })
            )
            .filter(Boolean);
        }
        return cleanSection;
      });
    }
  }
  if (body.seo !== undefined) {
    result.seo = validateSeoField(body.seo, errors);
  }
  if (!isUpdate || body.status !== undefined) {
    const status = String(body.status ?? "draft").trim().toLowerCase();
    if (!ALLOWED_CONTENT_STATUSES.has(status)) {
      errors.push({ field: "status", message: 'must be "draft", "published", or "archived"' });
    }
    result.status = status;
  }

  rejectUnsafeMarkupDeep(result, "product", errors);
  if (errors.length > 0) {
    throwValidation(errors);
  }
  return result;
}

export function validatePostPayload(body, { isUpdate = false } = {}) {
  assertObject(body);
  const errors = [];
  const allowed = new Set([
    "title",
    "slug",
    "cover",
    "excerpt",
    "bodyBlocks",
    "publishedAt",
    "seo",
    "status",
    "expectedVersion",
  ]);
  for (const key of Object.keys(body)) {
    if (!allowed.has(key)) {
      errors.push({ field: key, message: "unexpected field" });
    }
  }

  const result = {};
  if (isUpdate) {
    result.expectedVersion = validateExpectedVersion(body.expectedVersion, errors);
  }
  if (!isUpdate || body.title !== undefined) {
    result.title = validateString(body.title, "title", { required: true, maxLength: 240, errors });
  }
  if (!isUpdate || body.slug !== undefined) {
    const slug = validateString(body.slug, "slug", { required: true, maxLength: 160, errors }).toLowerCase();
    if (slug && (!SLUG_PATTERN.test(slug) || RESERVED_ROOT_SLUGS.has(slug))) {
      errors.push({ field: "slug", message: "must be a valid non-reserved lowercase slug" });
    }
    result.slug = slug;
  }
  if (body.cover !== undefined) {
    result.cover = validateImageField(body.cover, "cover", errors);
  }
  if (body.excerpt !== undefined) {
    result.excerpt = validateString(body.excerpt, "excerpt", { maxLength: 1000, errors });
  }
  if (body.bodyBlocks !== undefined) {
    if (!Array.isArray(body.bodyBlocks) || body.bodyBlocks.length > 200) {
      errors.push({ field: "bodyBlocks", message: "must be an array of at most 200 blocks" });
    } else {
      result.bodyBlocks = body.bodyBlocks.map((block, index) => {
        if (!isPlainObject(block)) {
          errors.push({ field: `bodyBlocks[${index}]`, message: "must be an object" });
          return null;
        }
        const tag = String(block.tag || "p").trim().toLowerCase();
        if (!["p", "h2", "h3"].includes(tag)) {
          errors.push({ field: `bodyBlocks[${index}].tag`, message: 'must be "p", "h2", or "h3"' });
        }
        const text = validateString(block.text, `bodyBlocks[${index}].text`, {
          required: true,
          maxLength: 5000,
          errors,
        });
        return { tag, text };
      });
    }
  }
  if (body.publishedAt !== undefined) {
    const normalized = normalizePublishedAt(body.publishedAt);
    if (normalized === undefined) {
      errors.push({ field: "publishedAt", message: "must be a valid date or ISO timestamp" });
    } else {
      result.publishedAt = normalized;
    }
  }
  if (body.seo !== undefined) {
    result.seo = validateSeoField(body.seo, errors);
  }
  if (!isUpdate || body.status !== undefined) {
    const status = String(body.status ?? "draft").trim().toLowerCase();
    if (!ALLOWED_CONTENT_STATUSES.has(status)) {
      errors.push({ field: "status", message: 'must be "draft", "published", or "archived"' });
    }
    result.status = status;
  }

  rejectUnsafeMarkupDeep(result, "post", errors);
  if (errors.length > 0) {
    throwValidation(errors);
  }
  return result;
}

export function validateReorderPayload(body) {
  assertObject(body);
  const errors = [];
  if (!Array.isArray(body.ids) || body.ids.length === 0 || body.ids.length > 500) {
    errors.push({ field: "ids", message: "must be a non-empty array of IDs" });
    throwValidation(errors);
  }
  const seen = new Set();
  const ids = [];
  for (const rawId of body.ids) {
    const id = typeof rawId === "string" ? rawId.trim() : "";
    if (!id || !ID_PATTERN.test(id)) {
      errors.push({ field: "ids", message: `invalid id "${rawId}"` });
      continue;
    }
    if (seen.has(id)) {
      errors.push({ field: "ids", message: `duplicate id "${id}"` });
      continue;
    }
    seen.add(id);
    ids.push(id);
  }
  if (errors.length > 0) {
    throwValidation(errors);
  }
  return { ids };
}

export function validatePagePayload(key, body) {
  assertObject(body);
  const errors = [];
  if (!ALLOWED_PAGE_KEYS.has(key)) {
    throwValidation([{ field: "key", message: "unknown page key" }]);
  }
  const expectedVersion = validateExpectedVersion(body.expectedVersion, errors, {
    allowNull: true,
  });
  const title = validateString(body.title, "title", { required: true, maxLength: 200, errors });
  const status = String(body.status ?? "draft").trim().toLowerCase();
  if (!ALLOWED_PAGE_STATUSES.has(status)) {
    errors.push({ field: "status", message: 'must be "draft" or "published"' });
  }
  const seo = validateSeoField(body.seo, errors);
  const sections = Array.isArray(body.sections) ? body.sections : [];

  const allowedSpecific = {
    home: ["heroSlides", "featuredCategories", "companyOverview", "benefits", "industries", "blogPreview"],
    aboutus: ["intro", "roadmap", "coreValues", "recognition", "legacy", "benefits", "teamApproved"],
    contactus: ["eyebrow", "heading", "mapEmbedUrl"],
    blogs: ["eyebrow", "heading"],
  }[key];

  const payload = {};
  for (const fieldKey of allowedSpecific) {
    if (body[fieldKey] !== undefined) {
      payload[fieldKey] = body[fieldKey];
    }
  }

  rejectUnsafeMarkupDeep({ title, seo, sections, payload }, `pages.${key}`, errors);
  if (errors.length > 0) {
    throwValidation(errors);
  }
  return {
    expectedVersion,
    key,
    title,
    status,
    seo,
    sections,
    payload,
  };
}

export function validateSettingsPayload(body) {
  assertObject(body);
  const errors = [];
  const expectedVersion = validateExpectedVersion(body.expectedVersion, errors, {
    allowNull: true,
  });
  const brandName = validateString(body.brandName, "brandName", {
    required: true,
    maxLength: 140,
    errors,
  });
  const homeHeaderMode = String(body.homeHeaderMode || "minimal").trim().toLowerCase();
  if (homeHeaderMode !== "minimal" && homeHeaderMode !== "full") {
    errors.push({ field: "homeHeaderMode", message: 'must be "minimal" or "full"' });
  }
  const status = String(body.status ?? "draft").trim().toLowerCase();
  if (!ALLOWED_PAGE_STATUSES.has(status)) {
    errors.push({ field: "status", message: 'must be "draft" or "published"' });
  }

  const rawLogos = isPlainObject(body.logos) ? body.logos : {};
  const logos = {
    light: validateImageField(rawLogos.light ?? null, "logos.light", errors),
    dark: validateImageField(rawLogos.dark ?? null, "logos.dark", errors),
  };

  const rawContact = isPlainObject(body.contact) ? body.contact : {};
  const email = validateString(rawContact.email ?? "", "contact.email", {
    maxLength: 254,
    errors,
  }).toLowerCase();
  if (email && !EMAIL_PATTERN.test(email)) {
    errors.push({ field: "contact.email", message: "must be a valid email address" });
  }
  const phone = validateString(rawContact.phone ?? "", "contact.phone", {
    maxLength: 32,
    errors,
  });
  if (phone && !PHONE_PATTERN.test(phone)) {
    errors.push({ field: "contact.phone", message: "must be a valid phone number" });
  }
  const address = validateString(rawContact.address ?? "", "contact.address", {
    maxLength: 400,
    errors,
  });
  const whatsappNumber = validateString(rawContact.whatsappNumber ?? "", "contact.whatsappNumber", {
    maxLength: 32,
    errors,
  });
  const whatsappDigits = whatsappNumber.replace(/\D/g, "");
  const contact = {
    email,
    emailHref: email ? `mailto:${email}` : "",
    phone,
    phoneHref: phone ? `tel:${phone.replace(/[^+\d]/g, "")}` : "",
    address,
    whatsappNumber,
    whatsappHref: whatsappDigits ? `https://wa.me/${whatsappDigits}` : "",
  };

  const socials = [];
  if (body.socials !== undefined) {
    if (!Array.isArray(body.socials) || body.socials.length > 10) {
      errors.push({ field: "socials", message: "must be an array of at most 10 links" });
    } else {
      body.socials.forEach((item, index) => {
        if (!isPlainObject(item)) {
          errors.push({ field: `socials[${index}]`, message: "must be an object" });
          return;
        }
        const id = validateString(item.id, `socials[${index}].id`, {
          required: true,
          maxLength: 40,
          errors,
        }).toLowerCase();
        const label = validateString(item.label, `socials[${index}].label`, {
          required: true,
          maxLength: 80,
          errors,
        });
        let href = null;
        if (item.href !== undefined && item.href !== null && String(item.href).trim() !== "") {
          const candidate = String(item.href).trim();
          try {
            const parsed = new URL(candidate);
            if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
              errors.push({ field: `socials[${index}].href`, message: "must use http or https" });
            } else {
              href = parsed.toString();
            }
          } catch {
            errors.push({ field: `socials[${index}].href`, message: "must be a valid URL" });
          }
        }
        socials.push({ id, label, href });
      });
    }
  }

  const navigation = [];
  if (!Array.isArray(body.navigation)) {
    errors.push({ field: "navigation", message: "must be an array" });
  } else {
    body.navigation.forEach((item, index) => {
      if (!isPlainObject(item)) {
        errors.push({ field: `navigation[${index}]`, message: "must be an object" });
        return;
      }
      const label = validateString(item.label, `navigation[${index}].label`, {
        required: true,
        maxLength: 60,
        errors,
      });
      const href = validateString(item.href, `navigation[${index}].href`, {
        required: true,
        maxLength: 200,
        errors,
      });
      const lowerHref = href.toLowerCase();
      if (
        !href.startsWith("/") ||
        href.startsWith("//") ||
        lowerHref.startsWith("/admin") ||
        lowerHref.startsWith("/api") ||
        href.includes("..")
      ) {
        errors.push({
          field: `navigation[${index}].href`,
          message: "must be a safe public site path (cannot reference /admin or /api)",
        });
      }
      navigation.push({
        label,
        href,
        ...(item.hasMenu ? { hasMenu: true } : {}),
      });
    });
  }

  const rawFooter = isPlainObject(body.footer) ? body.footer : {};
  const validateNavList = (list, fieldName) => {
    if (!Array.isArray(list)) {
      return [];
    }
    return list.map((item, index) => {
      if (!isPlainObject(item)) {
        errors.push({ field: `${fieldName}[${index}]`, message: "must be an object" });
        return { label: "", href: "/" };
      }
      const label = validateString(item.label, `${fieldName}[${index}].label`, {
        required: true,
        maxLength: 60,
        errors,
      });
      const href = validateString(item.href, `${fieldName}[${index}].href`, {
        required: true,
        maxLength: 200,
        errors,
      });
      const lowerHref = href.toLowerCase();
      if (
        !href.startsWith("/") ||
        href.startsWith("//") ||
        lowerHref.startsWith("/admin") ||
        lowerHref.startsWith("/api")
      ) {
        errors.push({
          field: `${fieldName}[${index}].href`,
          message: "must be a safe public site path",
        });
      }
      return { label, href };
    });
  };

  const footerContactStrip = isPlainObject(rawFooter.contactStrip)
    ? {
        heading: validateString(rawFooter.contactStrip.heading ?? "", "footer.contactStrip.heading", {
          maxLength: 200,
          errors,
        }),
        ctaLabel: validateString(rawFooter.contactStrip.ctaLabel ?? "", "footer.contactStrip.ctaLabel", {
          maxLength: 60,
          errors,
        }),
        ctaHref: validateString(rawFooter.contactStrip.ctaHref ?? "/contactus/", "footer.contactStrip.ctaHref", {
          maxLength: 200,
          errors,
        }),
      }
    : null;

  if (footerContactStrip && footerContactStrip.ctaHref.toLowerCase().startsWith("/admin")) {
    errors.push({
      field: "footer.contactStrip.ctaHref",
      message: "cannot reference /admin",
    });
  }

  const footer = {
    brandName: validateString(rawFooter.brandName ?? brandName, "footer.brandName", {
      maxLength: 140,
      errors,
    }),
    aboutText: validateString(rawFooter.aboutText ?? "", "footer.aboutText", {
      maxLength: 1000,
      errors,
    }),
    quickLinks: validateNavList(rawFooter.quickLinks, "footer.quickLinks"),
    links: validateNavList(rawFooter.links, "footer.links"),
    categoryOrder: Array.isArray(rawFooter.categoryOrder)
      ? rawFooter.categoryOrder
          .map((slug) => String(slug || "").trim().toLowerCase())
          .filter((slug) => SLUG_PATTERN.test(slug))
      : [],
    copyright: validateString(rawFooter.copyright ?? "", "footer.copyright", {
      maxLength: 200,
      errors,
    }),
    contactStrip: footerContactStrip,
  };

  rejectUnsafeMarkupDeep({ brandName, contact, socials, navigation, footer }, "settings", errors);
  if (errors.length > 0) {
    throwValidation(errors);
  }

  return {
    expectedVersion,
    brandName,
    homeHeaderMode,
    logos,
    contact,
    socials,
    navigation,
    footer,
    status,
  };
}

export function validateEnquiryStatusPayload(body) {
  assertObject(body);
  const errors = [];
  const expectedVersion = validateExpectedVersion(body.expectedVersion, errors);
  const status = String(body.status || "").trim().toLowerCase();
  if (!ALLOWED_ENQUIRY_STATUSES.has(status)) {
    errors.push({
      field: "status",
      message: 'must be "received", "in_review", "responded", or "archived"',
    });
  }
  if (errors.length > 0) {
    throwValidation(errors);
  }
  return { expectedVersion, status };
}

export function validateMediaAltPayload(body) {
  assertObject(body);
  const errors = [];
  const expectedVersion = validateExpectedVersion(body.expectedVersion, errors);
  const alt = validateString(body.alt ?? "", "alt", { maxLength: 240, errors });
  if (errors.length > 0) {
    throwValidation(errors);
  }
  return { expectedVersion, alt };
}
