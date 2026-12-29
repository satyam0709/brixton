import crypto from "node:crypto";
import { AppError } from "../../middleware/errors.js";
import { serializeEnquiry } from "../enquiries/enquiry.model.js";
import { PERMISSIONS, roleHasPermission } from "../auth/roles.js";
import { packPageDocument } from "./cms.repository.js";
import {
  ALLOWED_PAGE_KEYS,
  RESERVED_ROOT_SLUGS,
} from "./cms.validation.js";

function computeDetailStatus(product) {
  const hasOverview = typeof product.overview === "string" && product.overview.trim().length > 0;
  const hasTypes = Array.isArray(product.types) && product.types.length > 0;
  const hasSections = Array.isArray(product.sections) && product.sections.length > 0;
  return hasOverview || hasTypes || hasSections ? "Present" : "Empty";
}

function computeImageStatus(product) {
  return product.thumbnail || product.featuredImage ? "Matched" : "Missing";
}

function versionConflictError(entityLabel) {
  return new AppError({
    statusCode: 409,
    code: "VERSION_CONFLICT",
    message: `${entityLabel} was modified by another session. Reload and retry.`,
  });
}

function notFoundError(entityLabel) {
  return new AppError({
    statusCode: 404,
    code: "NOT_FOUND",
    message: `${entityLabel} not found`,
  });
}

export function createCmsService({
  cmsRepository,
  catalogueStore = null,
  databaseConnection,
}) {
  function assertDbReady() {
    if (!databaseConnection || databaseConnection.readyState !== 1) {
      throw new AppError({
        statusCode: 503,
        code: "SERVICE_UNAVAILABLE",
        message: "CMS database is currently unavailable",
      });
    }
  }

  function invalidateCache() {
    if (catalogueStore && typeof catalogueStore.invalidatePublicationCache === "function") {
      catalogueStore.invalidatePublicationCache();
    }
  }

  async function assertCategoryExists(slug) {
    const category = await cmsRepository.findCategoryBySlug(slug);
    if (!category) {
      throw new AppError({
        statusCode: 422,
        code: "VALIDATION_ERROR",
        message: "Referenced category does not exist",
        fields: [{ field: "categorySlug", message: `unknown category "${slug}"` }],
      });
    }
    return category;
  }

  async function listCategories() {
    assertDbReady();
    const [categories, products] = await Promise.all([
      cmsRepository.listCategories(),
      cmsRepository.listProducts(),
    ]);
    const counts = new Map();
    for (const product of products) {
      counts.set(product.categorySlug, (counts.get(product.categorySlug) || 0) + 1);
    }
    return {
      data: categories.map((category) => ({
        ...category,
        productCount: counts.get(category.slug) || 0,
      })),
      meta: { total: categories.length },
    };
  }

  async function getCategory(id) {
    assertDbReady();
    const category = await cmsRepository.findCategoryById(id);
    if (!category) {
      throw notFoundError("Category");
    }
    const productCount = await cmsRepository.countProductsByCategorySlug(category.slug);
    return { data: { ...category, productCount } };
  }

  async function createCategory(payload, actor) {
    assertDbReady();
    const existingSlug = await cmsRepository.findCategoryBySlug(payload.slug);
    if (existingSlug) {
      throw new AppError({
        statusCode: 409,
        code: "SLUG_EXISTS",
        message: `A category with slug "${payload.slug}" already exists`,
      });
    }

    const categories = await cmsRepository.listCategories();
    const id = `cat_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
    const isPublished = payload.status === "published";
    const created = await cmsRepository.createCategory({
      id,
      name: payload.name,
      slug: payload.slug,
      legacyPath: `/product-category/${payload.slug}/`,
      sortOrder: payload.sortOrder ?? categories.length + 1,
      image: payload.image ?? null,
      status: payload.status,
      approved: isPublished,
      approvalFlags: isPublished ? [] : ["unapproved-draft"],
      everPublished: isPublished,
    });

    invalidateCache();
    await cmsRepository.appendRevision({
      entityType: "category",
      entityId: created.id,
      action: isPublished ? "publish" : "create",
      version: created.version,
      actor,
      summary: `Created category "${created.name}" (${created.status})`,
      changedFields: Object.keys(payload),
    });

    return { data: { ...created, productCount: 0 } };
  }

  async function updateCategory(id, payload, actor) {
    assertDbReady();
    const existing = await cmsRepository.findCategoryById(id);
    if (!existing) {
      throw notFoundError("Category");
    }
    if (existing.version !== payload.expectedVersion) {
      throw versionConflictError("Category");
    }

    const nextSlug = payload.slug ?? existing.slug;
    const slugChanged = nextSlug !== existing.slug;
    if (slugChanged) {
      const collision = await cmsRepository.findCategoryBySlug(nextSlug);
      if (collision && collision.id !== existing.id) {
        throw new AppError({
          statusCode: 409,
          code: "SLUG_EXISTS",
          message: `A category with slug "${nextSlug}" already exists`,
        });
      }
    }

    const nextStatus = payload.status ?? existing.status;
    const isPublished = nextStatus === "published";
    const nextLegacyPath = `/product-category/${nextSlug}/`;
    const setFields = {
      name: payload.name ?? existing.name,
      slug: nextSlug,
      legacyPath: nextLegacyPath,
      sortOrder: payload.sortOrder ?? existing.sortOrder,
      image: payload.image !== undefined ? payload.image : existing.image,
      status: nextStatus,
      approved: isPublished,
      approvalFlags: isPublished
        ? []
        : Array.isArray(existing.approvalFlags)
          ? existing.approvalFlags
          : [],
      everPublished: existing.everPublished || isPublished,
    };

    const updated = await cmsRepository.updateCategoryWithVersion(
      id,
      payload.expectedVersion,
      setFields
    );
    if (!updated) {
      throw versionConflictError("Category");
    }

    if (slugChanged) {
      await cmsRepository.cascadeCategorySlug(existing.slug, nextSlug);
      if (existing.everPublished) {
        await cmsRepository.recordRedirect({
          fromPath: existing.legacyPath,
          toPath: nextLegacyPath,
          entityType: "category",
          entityId: existing.id,
        });
      }
    }

    invalidateCache();
    const action =
      nextStatus !== existing.status
        ? nextStatus === "published"
          ? "publish"
          : nextStatus === "archived"
            ? "archive"
            : "unpublish"
        : "update";
    await cmsRepository.appendRevision({
      entityType: "category",
      entityId: updated.id,
      action,
      version: updated.version,
      actor,
      summary: `Updated category "${updated.name}" (${updated.status})${slugChanged ? ` [redirect ${existing.legacyPath} -> ${nextLegacyPath}]` : ""}`,
      changedFields: Object.keys(payload).filter((key) => key !== "expectedVersion"),
    });

    const productCount = await cmsRepository.countProductsByCategorySlug(updated.slug);
    return { data: { ...updated, productCount } };
  }

  async function deleteCategory(id, expectedVersion, actor) {
    assertDbReady();
    const existing = await cmsRepository.findCategoryById(id);
    if (!existing) {
      throw notFoundError("Category");
    }
    if (expectedVersion !== null && existing.version !== expectedVersion) {
      throw versionConflictError("Category");
    }
    const productCount = await cmsRepository.countProductsByCategorySlug(existing.slug);
    if (productCount > 0) {
      throw new AppError({
        statusCode: 409,
        code: "CATEGORY_IN_USE",
        message: `Cannot delete category "${existing.name}" while ${productCount} product(s) reference it`,
        details: { productCount },
      });
    }

    const deletedCount = await cmsRepository.deleteCategoryById(id, existing.version);
    if (deletedCount === 0) {
      throw versionConflictError("Category");
    }
    invalidateCache();
    await cmsRepository.appendRevision({
      entityType: "category",
      entityId: existing.id,
      action: "delete",
      version: existing.version,
      actor,
      summary: `Deleted unreferenced category "${existing.name}"`,
      changedFields: ["deleted"],
    });
    return { data: { deleted: true, id: existing.id } };
  }

  async function reorderCategories(ids, actor) {
    assertDbReady();
    const existing = await cmsRepository.listCategories();
    const existingSet = new Set(existing.map((item) => item.id));
    for (const id of ids) {
      if (!existingSet.has(id)) {
        throw new AppError({
          statusCode: 422,
          code: "VALIDATION_ERROR",
          message: `Unknown category ID "${id}"`,
        });
      }
    }
    const remaining = existing.map((item) => item.id).filter((id) => !ids.includes(id));
    const reordered = await cmsRepository.reorderCategories([...ids, ...remaining]);
    invalidateCache();
    await cmsRepository.appendRevision({
      entityType: "category",
      entityId: "all",
      action: "reorder",
      version: 1,
      actor,
      summary: `Reordered ${ids.length} categories`,
      changedFields: ["sortOrder"],
    });
    return { data: reordered, meta: { total: reordered.length } };
  }

  async function listProducts({ category = null, status = null } = {}) {
    assertDbReady();
    const items = await cmsRepository.listProducts({ category, status });
    return { data: items, meta: { total: items.length } };
  }

  async function getProduct(id) {
    assertDbReady();
    const product = await cmsRepository.findProductById(id);
    if (!product) {
      throw notFoundError("Product");
    }
    return { data: product };
  }

  async function createProduct(payload, actor) {
    assertDbReady();
    await assertCategoryExists(payload.categorySlug);
    const legacyPath = `/${payload.routePrefix}/${payload.slug}/`;
    const collision = await cmsRepository.findProductByLegacyPath(legacyPath);
    if (collision) {
      throw new AppError({
        statusCode: 409,
        code: "PATH_EXISTS",
        message: `A product already uses path "${legacyPath}"`,
      });
    }

    const provisionalName = Boolean(payload.provisionalName);
    const merged = {
      thumbnail: payload.thumbnail ?? null,
      featuredImage: payload.featuredImage ?? null,
      overview: payload.overview ?? "",
      types: payload.types ?? [],
      sections: payload.sections ?? [],
    };
    const detailStatus = computeDetailStatus(merged);
    const imageStatus = computeImageStatus(merged);
    const isPublished = payload.status === "published";

    if (isPublished && (provisionalName || detailStatus === "Empty")) {
      throw new AppError({
        statusCode: 422,
        code: "PUBLISH_BLOCKED",
        message:
          "Cannot publish product with provisional name or missing detail content (overview, types, or sections)",
      });
    }

    const products = await cmsRepository.listProducts();
    const id = `prod_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
    const approvalFlags = isPublished
      ? []
      : [
          ...(provisionalName ? ["provisional-name"] : []),
          ...(detailStatus === "Empty" ? ["missing-detail-html"] : []),
          "unapproved-draft",
        ];

    const created = await cmsRepository.createProduct({
      id,
      slug: payload.slug,
      routePrefix: payload.routePrefix,
      legacyPath,
      categorySlug: payload.categorySlug,
      name: payload.name,
      sortOrder: payload.sortOrder ?? products.length + 1,
      ...merged,
      provisionalName,
      detailStatus,
      imageStatus,
      seo: payload.seo ?? {},
      status: payload.status,
      approved: isPublished,
      approvalFlags,
      everPublished: isPublished,
    });

    invalidateCache();
    await cmsRepository.appendRevision({
      entityType: "product",
      entityId: created.id,
      action: isPublished ? "publish" : "create",
      version: created.version,
      actor,
      summary: `Created product "${created.name}" (${created.status})`,
      changedFields: Object.keys(payload),
    });

    return { data: created };
  }

  async function updateProduct(id, payload, actor) {
    assertDbReady();
    const existing = await cmsRepository.findProductById(id);
    if (!existing) {
      throw notFoundError("Product");
    }
    if (existing.version !== payload.expectedVersion) {
      throw versionConflictError("Product");
    }

    const nextCategorySlug = payload.categorySlug ?? existing.categorySlug;
    await assertCategoryExists(nextCategorySlug);
    const nextPrefix = payload.routePrefix ?? existing.routePrefix ?? "service";
    const nextSlug = payload.slug ?? existing.slug;
    const nextLegacyPath = `/${nextPrefix}/${nextSlug}/`;
    const pathChanged = nextLegacyPath !== existing.legacyPath;

    if (pathChanged) {
      const collision = await cmsRepository.findProductByLegacyPath(nextLegacyPath);
      if (collision && collision.id !== existing.id) {
        throw new AppError({
          statusCode: 409,
          code: "PATH_EXISTS",
          message: `A product already uses path "${nextLegacyPath}"`,
        });
      }
    }

    const nextThumbnail = payload.thumbnail !== undefined ? payload.thumbnail : existing.thumbnail;
    const nextFeatured =
      payload.featuredImage !== undefined ? payload.featuredImage : existing.featuredImage;
    const nextOverview = payload.overview !== undefined ? payload.overview : existing.overview;
    const nextTypes = payload.types !== undefined ? payload.types : existing.types;
    const nextSections = payload.sections !== undefined ? payload.sections : existing.sections;
    const nextProvisional =
      payload.provisionalName !== undefined
        ? payload.provisionalName
        : Boolean(existing.provisionalName);
    const detailStatus = computeDetailStatus({
      overview: nextOverview,
      types: nextTypes,
      sections: nextSections,
    });
    const imageStatus = computeImageStatus({
      thumbnail: nextThumbnail,
      featuredImage: nextFeatured,
    });
    const nextStatus = payload.status ?? existing.status;
    const isPublished = nextStatus === "published";

    if (isPublished && (nextProvisional || detailStatus === "Empty")) {
      throw new AppError({
        statusCode: 422,
        code: "PUBLISH_BLOCKED",
        message:
          "Cannot publish product with provisional name or missing detail content (overview, types, or sections)",
      });
    }

    const approvalFlags = isPublished
      ? []
      : [
          ...(nextProvisional ? ["provisional-name"] : []),
          ...(detailStatus === "Empty" ? ["missing-detail-html"] : []),
        ];

    const updated = await cmsRepository.updateProductWithVersion(id, payload.expectedVersion, {
      name: payload.name ?? existing.name,
      slug: nextSlug,
      routePrefix: nextPrefix,
      legacyPath: nextLegacyPath,
      categorySlug: nextCategorySlug,
      sortOrder: payload.sortOrder ?? existing.sortOrder,
      thumbnail: nextThumbnail,
      featuredImage: nextFeatured,
      overview: nextOverview,
      types: nextTypes,
      sections: nextSections,
      provisionalName: nextProvisional,
      detailStatus,
      imageStatus,
      seo: payload.seo !== undefined ? payload.seo : existing.seo,
      status: nextStatus,
      approved: isPublished,
      approvalFlags,
      everPublished: existing.everPublished || isPublished,
    });
    if (!updated) {
      throw versionConflictError("Product");
    }

    if (pathChanged && existing.everPublished) {
      await cmsRepository.recordRedirect({
        fromPath: existing.legacyPath,
        toPath: nextLegacyPath,
        entityType: "product",
        entityId: existing.id,
      });
    }

    invalidateCache();
    const action =
      nextStatus !== existing.status
        ? nextStatus === "published"
          ? "publish"
          : nextStatus === "archived"
            ? "archive"
            : "unpublish"
        : "update";
    await cmsRepository.appendRevision({
      entityType: "product",
      entityId: updated.id,
      action,
      version: updated.version,
      actor,
      summary: `Updated product "${updated.name}" (${updated.status})${pathChanged ? ` [redirect ${existing.legacyPath} -> ${nextLegacyPath}]` : ""}`,
      changedFields: Object.keys(payload).filter((key) => key !== "expectedVersion"),
    });

    return { data: updated };
  }

  async function deleteProduct(id, expectedVersion, actor) {
    assertDbReady();
    const existing = await cmsRepository.findProductById(id);
    if (!existing) {
      throw notFoundError("Product");
    }
    if (expectedVersion !== null && existing.version !== expectedVersion) {
      throw versionConflictError("Product");
    }

    const hasEnquiry = await cmsRepository.hasEnquiryReferenceForProduct(existing.id);
    const shouldArchive = Boolean(existing.everPublished) || hasEnquiry;

    if (shouldArchive) {
      const archived = await cmsRepository.updateProductWithVersion(id, existing.version, {
        status: "archived",
        approved: false,
      });
      if (!archived) {
        throw versionConflictError("Product");
      }
      invalidateCache();
      await cmsRepository.appendRevision({
        entityType: "product",
        entityId: existing.id,
        action: "archive",
        version: archived.version,
        actor,
        summary: `Archived product "${existing.name}" (${hasEnquiry ? "linked to enquiries" : "previously published"})`,
        changedFields: ["status", "approved"],
      });
      return { data: { archived: true, deleted: false, item: archived } };
    }

    const deletedCount = await cmsRepository.deleteProductById(id, existing.version);
    if (deletedCount === 0) {
      throw versionConflictError("Product");
    }
    invalidateCache();
    await cmsRepository.appendRevision({
      entityType: "product",
      entityId: existing.id,
      action: "delete",
      version: existing.version,
      actor,
      summary: `Deleted unlinked draft product "${existing.name}"`,
      changedFields: ["deleted"],
    });
    return { data: { archived: false, deleted: true, id: existing.id } };
  }

  async function reorderProducts(ids, actor) {
    assertDbReady();
    const existing = await cmsRepository.listProducts();
    const existingSet = new Set(existing.map((item) => item.id));
    for (const id of ids) {
      if (!existingSet.has(id)) {
        throw new AppError({
          statusCode: 422,
          code: "VALIDATION_ERROR",
          message: `Unknown product ID "${id}"`,
        });
      }
    }
    const remaining = existing.map((item) => item.id).filter((id) => !ids.includes(id));
    const reordered = await cmsRepository.reorderProducts([...ids, ...remaining]);
    invalidateCache();
    await cmsRepository.appendRevision({
      entityType: "product",
      entityId: "all",
      action: "reorder",
      version: 1,
      actor,
      summary: `Reordered ${ids.length} products`,
      changedFields: ["sortOrder"],
    });
    return { data: reordered, meta: { total: reordered.length } };
  }

  async function listPosts({ status = null } = {}) {
    assertDbReady();
    const items = await cmsRepository.listPosts({ status });
    return { data: items, meta: { total: items.length } };
  }

  async function getPost(id) {
    assertDbReady();
    const post = await cmsRepository.findPostById(id);
    if (!post) {
      throw notFoundError("Post");
    }
    return { data: post };
  }

  async function createPost(payload, actor) {
    assertDbReady();
    if (RESERVED_ROOT_SLUGS.has(payload.slug)) {
      throw new AppError({
        statusCode: 422,
        code: "VALIDATION_ERROR",
        message: "Post slug is reserved",
      });
    }
    const collision = await cmsRepository.findPostBySlug(payload.slug);
    if (collision) {
      throw new AppError({
        statusCode: 409,
        code: "SLUG_EXISTS",
        message: `A post with slug "${payload.slug}" already exists`,
      });
    }

    const isPublished = payload.status === "published";
    const publishedAt = payload.publishedAt ?? null;
    if (isPublished && !publishedAt) {
      throw new AppError({
        statusCode: 422,
        code: "VALIDATION_ERROR",
        message: "A verified publishedAt date is required before publishing a post",
        fields: [{ field: "publishedAt", message: "is required when publishing" }],
      });
    }

    const id = `post_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
    const created = await cmsRepository.createPost({
      id,
      title: payload.title,
      slug: payload.slug,
      legacyPath: `/${payload.slug}/`,
      cover: payload.cover ?? null,
      excerpt: payload.excerpt ?? "",
      bodyBlocks: payload.bodyBlocks ?? [],
      publishedAt,
      seo: payload.seo ?? {},
      status: payload.status,
      approved: isPublished,
      approvalFlags: isPublished ? [] : ["unapproved-draft"],
      everPublished: isPublished,
    });

    invalidateCache();
    await cmsRepository.appendRevision({
      entityType: "post",
      entityId: created.id,
      action: isPublished ? "publish" : "create",
      version: created.version,
      actor,
      summary: `Created post "${created.title}" (${created.status})`,
      changedFields: Object.keys(payload),
    });

    return { data: created };
  }

  async function updatePost(id, payload, actor) {
    assertDbReady();
    const existing = await cmsRepository.findPostById(id);
    if (!existing) {
      throw notFoundError("Post");
    }
    if (existing.version !== payload.expectedVersion) {
      throw versionConflictError("Post");
    }

    const nextSlug = payload.slug ?? existing.slug;
    const slugChanged = nextSlug !== existing.slug;
    if (slugChanged) {
      const collision = await cmsRepository.findPostBySlug(nextSlug);
      if (collision && collision.id !== existing.id) {
        throw new AppError({
          statusCode: 409,
          code: "SLUG_EXISTS",
          message: `A post with slug "${nextSlug}" already exists`,
        });
      }
    }

    const nextStatus = payload.status ?? existing.status;
    const isPublished = nextStatus === "published";
    const nextPublishedAt =
      payload.publishedAt !== undefined ? payload.publishedAt : existing.publishedAt;
    if (isPublished && !nextPublishedAt) {
      throw new AppError({
        statusCode: 422,
        code: "VALIDATION_ERROR",
        message: "A verified publishedAt date is required before publishing a post",
        fields: [{ field: "publishedAt", message: "is required when publishing" }],
      });
    }

    const nextLegacyPath = `/${nextSlug}/`;
    const updated = await cmsRepository.updatePostWithVersion(id, payload.expectedVersion, {
      title: payload.title ?? existing.title,
      slug: nextSlug,
      legacyPath: nextLegacyPath,
      cover: payload.cover !== undefined ? payload.cover : existing.cover,
      excerpt: payload.excerpt !== undefined ? payload.excerpt : existing.excerpt,
      bodyBlocks: payload.bodyBlocks !== undefined ? payload.bodyBlocks : existing.bodyBlocks,
      publishedAt: nextPublishedAt,
      seo: payload.seo !== undefined ? payload.seo : existing.seo,
      status: nextStatus,
      approved: isPublished,
      approvalFlags: isPublished ? [] : existing.approvalFlags || [],
      everPublished: existing.everPublished || isPublished,
    });
    if (!updated) {
      throw versionConflictError("Post");
    }

    if (slugChanged && existing.everPublished) {
      await cmsRepository.recordRedirect({
        fromPath: existing.legacyPath,
        toPath: nextLegacyPath,
        entityType: "post",
        entityId: existing.id,
      });
    }

    invalidateCache();
    const action =
      nextStatus !== existing.status
        ? nextStatus === "published"
          ? "publish"
          : nextStatus === "archived"
            ? "archive"
            : "unpublish"
        : "update";
    await cmsRepository.appendRevision({
      entityType: "post",
      entityId: updated.id,
      action,
      version: updated.version,
      actor,
      summary: `Updated post "${updated.title}" (${updated.status})${slugChanged ? ` [redirect ${existing.legacyPath} -> ${nextLegacyPath}]` : ""}`,
      changedFields: Object.keys(payload).filter((key) => key !== "expectedVersion"),
    });

    return { data: updated };
  }

  async function deletePost(id, expectedVersion, actor) {
    assertDbReady();
    const existing = await cmsRepository.findPostById(id);
    if (!existing) {
      throw notFoundError("Post");
    }
    if (expectedVersion !== null && existing.version !== expectedVersion) {
      throw versionConflictError("Post");
    }

    const homePage = await cmsRepository.findPageByKey("home");
    const homeSlugs = Array.isArray(homePage?.blogPreview?.postSlugs)
      ? homePage.blogPreview.postSlugs
      : [];
    const referencedByHome = homeSlugs.includes(existing.slug);
    const shouldArchive = Boolean(existing.everPublished) || referencedByHome;

    if (shouldArchive) {
      const archived = await cmsRepository.updatePostWithVersion(id, existing.version, {
        status: "archived",
        approved: false,
      });
      if (!archived) {
        throw versionConflictError("Post");
      }
      invalidateCache();
      await cmsRepository.appendRevision({
        entityType: "post",
        entityId: existing.id,
        action: "archive",
        version: archived.version,
        actor,
        summary: `Archived post "${existing.title}" (${referencedByHome ? "referenced by home page" : "previously published"})`,
        changedFields: ["status", "approved"],
      });
      return { data: { archived: true, deleted: false, item: archived } };
    }

    const deletedCount = await cmsRepository.deletePostById(id, existing.version);
    if (deletedCount === 0) {
      throw versionConflictError("Post");
    }
    invalidateCache();
    await cmsRepository.appendRevision({
      entityType: "post",
      entityId: existing.id,
      action: "delete",
      version: existing.version,
      actor,
      summary: `Deleted unlinked draft post "${existing.title}"`,
      changedFields: ["deleted"],
    });
    return { data: { archived: false, deleted: true, id: existing.id } };
  }

  async function listPages() {
    assertDbReady();
    const pages = await cmsRepository.listPages();
    return { data: pages, meta: { total: pages.length } };
  }

  async function getPage(key) {
    assertDbReady();
    if (!ALLOWED_PAGE_KEYS.has(key)) {
      throw notFoundError("Page");
    }
    const page = await cmsRepository.findPageByKey(key);
    if (!page) {
      throw notFoundError("Page");
    }
    return { data: page };
  }

  async function savePage(key, payload, actor) {
    assertDbReady();
    const existing = await cmsRepository.findPageByKey(key);
    const isPublished = payload.status === "published";
    const mergedPage = {
      ...(existing || {}),
      ...payload.payload,
      key,
      title: payload.title,
      sections: payload.sections,
      seo: payload.seo,
      status: payload.status,
      approved: isPublished,
      approvalFlags: isPublished ? [] : existing?.approvalFlags || [],
    };
    const packed = packPageDocument(mergedPage);

    const updated = await cmsRepository.upsertPageWithVersion(
      key,
      existing ? payload.expectedVersion : null,
      packed
    );
    if (!updated) {
      throw versionConflictError("Page");
    }

    invalidateCache();
    await cmsRepository.appendRevision({
      entityType: "page",
      entityId: key,
      action: isPublished ? "publish" : existing ? "update" : "create",
      version: updated.version,
      actor,
      summary: `Saved page "${key}" (${updated.status})`,
      changedFields: Object.keys(payload.payload),
    });

    return { data: updated };
  }

  async function getSettings() {
    assertDbReady();
    const settings = await cmsRepository.findSettings();
    if (!settings) {
      throw notFoundError("Settings");
    }
    return { data: settings };
  }

  async function saveSettings(payload, actor) {
    assertDbReady();
    const existing = await cmsRepository.findSettings();
    const isPublished = payload.status === "published";
    const setFields = {
      brandName: payload.brandName,
      homeHeaderMode: payload.homeHeaderMode,
      logos: payload.logos,
      contact: payload.contact,
      socials: payload.socials,
      navigation: payload.navigation,
      footer: payload.footer,
      status: payload.status,
      approved: isPublished,
      approvalFlags: isPublished ? [] : existing?.approvalFlags || [],
    };

    const updated = await cmsRepository.upsertSettingsWithVersion(
      existing ? payload.expectedVersion : null,
      setFields
    );
    if (!updated) {
      throw versionConflictError("Settings");
    }

    invalidateCache();
    await cmsRepository.appendRevision({
      entityType: "settings",
      entityId: "default",
      action: isPublished ? "publish" : existing ? "update" : "create",
      version: updated.version,
      actor,
      summary: `Updated site settings (${updated.status})`,
      changedFields: Object.keys(setFields),
    });

    return { data: updated };
  }

  async function listEnquiries(query) {
    assertDbReady();
    const result = await cmsRepository.listAdminEnquiries(query);
    return {
      data: result.docs.map(serializeEnquiry),
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
      },
    };
  }

  async function getEnquiry(id) {
    assertDbReady();
    const doc = await cmsRepository.findAdminEnquiryById(id);
    if (!doc) {
      throw notFoundError("Enquiry");
    }
    return { data: serializeEnquiry(doc) };
  }

  async function updateEnquiryStatus(id, payload, actor) {
    assertDbReady();
    const existing = await cmsRepository.findAdminEnquiryById(id);
    if (!existing) {
      throw notFoundError("Enquiry");
    }
    const currentVersion = existing.version ?? 1;
    if (currentVersion !== payload.expectedVersion) {
      throw versionConflictError("Enquiry");
    }
    const updated = await cmsRepository.updateEnquiryStatusWithVersion(
      id,
      payload.expectedVersion,
      payload.status
    );
    if (!updated) {
      throw versionConflictError("Enquiry");
    }
    const serialized = serializeEnquiry(updated);
    await cmsRepository.appendRevision({
      entityType: "enquiry",
      entityId: id,
      action: "status_change",
      version: serialized.version,
      actor,
      summary: `Enquiry ${id} status changed from ${existing.status} to ${payload.status}`,
      changedFields: ["status"],
    });
    return { data: serialized };
  }

  async function listRedirects() {
    assertDbReady();
    const rules = await cmsRepository.listRedirects();
    return { data: rules, meta: { total: rules.length } };
  }

  async function listHistory({ actor, entityType = null, entityId = null, page = 1, limit = 50 }) {
    assertDbReady();
    const allowedEntityTypes = [];
    if (roleHasPermission(actor.role, PERMISSIONS.CATALOGUE_READ)) {
      allowedEntityTypes.push("category", "product", "post", "page", "media", "redirect");
    }
    if (roleHasPermission(actor.role, PERMISSIONS.SETTINGS_WRITE)) {
      allowedEntityTypes.push("settings");
    }
    if (roleHasPermission(actor.role, PERMISSIONS.ENQUIRIES_READ)) {
      allowedEntityTypes.push("enquiry");
    }

    const result = await cmsRepository.listRevisions({
      entityTypes: allowedEntityTypes,
      entityType,
      entityId,
      page,
      limit,
    });
    return {
      data: result.items,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
      },
    };
  }

  return {
    listCategories,
    getCategory,
    createCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
    listProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct,
    reorderProducts,
    listPosts,
    getPost,
    createPost,
    updatePost,
    deletePost,
    listPages,
    getPage,
    savePage,
    getSettings,
    saveSettings,
    listEnquiries,
    getEnquiry,
    updateEnquiryStatus,
    listRedirects,
    listHistory,
  };
}
