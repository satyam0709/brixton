import { AppError } from "../../middleware/errors.js";
import {
  projectPublicCategory,
  projectPublicPage,
  projectPublicPostDetail,
  projectPublicPostSummary,
  projectPublicProductDetail,
  projectPublicProductSummary,
  projectPublicSettings,
  projectPublicTeamMember,
} from "./publicContent.projection.js";

const ALLOWED_PUBLIC_PAGE_KEYS = new Set(["home", "aboutus", "contactus", "blogs"]);
const RESERVED_ROOT_SLUGS = new Set([
  "aboutus",
  "blogs",
  "contactus",
  "products",
  "service",
  "product-category",
  "team",
  "admin",
  "api",
]);

function hasValidPublishDate(post) {
  return (
    typeof post?.publishedAt === "string" &&
    post.publishedAt.trim().length > 0 &&
    !Number.isNaN(Date.parse(post.publishedAt))
  );
}

export function createPublicContentService({
  catalogueStore,
  cmsRepository = null,
  nodeEnv = "development",
  allowPreviewContent = false,
}) {
  const includePreview = Boolean(allowPreviewContent) && nodeEnv !== "production";

  function isVisible(record) {
    if (!record || typeof record !== "object") {
      return false;
    }
    if (record.status === "archived") {
      return false;
    }
    if (!includePreview) {
      return record.status === "published" && record.approved === true;
    }
    return record.status === "published" || record.status === "draft";
  }

  async function loadVisibleSnapshot() {
    let raw;
    try {
      raw = await catalogueStore.getSnapshot();
    } catch {
      throw new AppError({
        statusCode: 503,
        code: "SERVICE_UNAVAILABLE",
        message: "Content repository is temporarily unavailable",
      });
    }

    const categories = (Array.isArray(raw.categories) ? raw.categories : []).filter(
      isVisible
    );
    const visibleCategorySlugs = new Set(categories.map((category) => category.slug));
    const products = (Array.isArray(raw.products) ? raw.products : []).filter(
      (product) => isVisible(product) && visibleCategorySlugs.has(product.categorySlug)
    );
    const posts = (Array.isArray(raw.posts) ? raw.posts : []).filter(isVisible);

    const pages = {};
    if (raw.pages && typeof raw.pages === "object") {
      for (const [key, page] of Object.entries(raw.pages)) {
        if (ALLOWED_PUBLIC_PAGE_KEYS.has(key) && isVisible(page)) {
          pages[key] = page;
        }
      }
    }

    const settings = isVisible(raw.settings) ? raw.settings : null;
    const team =
      raw.pages?.aboutus?.teamApproved === true && Array.isArray(raw.team)
        ? raw.team.filter(isVisible)
        : [];

    return {
      settings,
      pages,
      categories,
      products,
      posts,
      team,
    };
  }

  async function getSettings() {
    const snapshot = await loadVisibleSnapshot();
    if (!snapshot.settings) {
      return null;
    }
    return {
      data: projectPublicSettings(snapshot.settings),
    };
  }

  async function getPageByKey(key) {
    const snapshot = await loadVisibleSnapshot();
    if (!ALLOWED_PUBLIC_PAGE_KEYS.has(key)) {
      return null;
    }
    const page = snapshot.pages[key];
    return page ? { data: projectPublicPage(page) } : null;
  }

  async function listCategories() {
    const snapshot = await loadVisibleSnapshot();
    const countsBySlug = new Map();
    for (const product of snapshot.products) {
      countsBySlug.set(
        product.categorySlug,
        (countsBySlug.get(product.categorySlug) || 0) + 1
      );
    }

    const ordered = [...snapshot.categories].sort(
      (a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug)
    );
    const data = ordered.map((category) =>
      projectPublicCategory(category, countsBySlug.get(category.slug) || 0)
    );

    return {
      data,
      meta: {
        total: data.length,
      },
    };
  }

  async function listProducts({ category, page, limit, sort }) {
    const snapshot = await loadVisibleSnapshot();
    const filtered = category
      ? snapshot.products.filter((product) => product.categorySlug === category)
      : snapshot.products;

    const sorted = [...filtered].sort((a, b) => {
      if (sort === "name") {
        return a.name.localeCompare(b.name, "en") || a.id.localeCompare(b.id);
      }
      return a.sortOrder - b.sortOrder || a.id.localeCompare(b.id);
    });

    const start = (page - 1) * limit;
    const data = sorted
      .slice(start, start + limit)
      .map(projectPublicProductSummary);

    return {
      data,
      meta: {
        total: filtered.length,
        page,
        limit,
        category,
      },
    };
  }

  async function getProductByPrefixAndSlug(prefix, slug) {
    const snapshot = await loadVisibleSnapshot();
    const targetPath = `/${prefix}/${slug}/`;
    const product = snapshot.products.find((item) => item.legacyPath === targetPath);
    return product ? { data: projectPublicProductDetail(product) } : null;
  }

  async function listPosts({ page, limit, sort }) {
    const snapshot = await loadVisibleSnapshot();
    const sorted = [...snapshot.posts].sort((a, b) => {
      const aHasDate = hasValidPublishDate(a);
      const bHasDate = hasValidPublishDate(b);
      if (aHasDate && !bHasDate) {
        return -1;
      }
      if (!aHasDate && bHasDate) {
        return 1;
      }
      if (aHasDate && bHasDate) {
        const diff =
          sort === "oldest"
            ? Date.parse(a.publishedAt) - Date.parse(b.publishedAt)
            : Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
        if (diff !== 0) {
          return diff;
        }
      }
      return a.id.localeCompare(b.id);
    });

    const start = (page - 1) * limit;
    const data = sorted
      .slice(start, start + limit)
      .map(projectPublicPostSummary);

    return {
      data,
      meta: {
        total: sorted.length,
        page,
        limit,
      },
    };
  }

  async function getPostBySlug(slug) {
    if (RESERVED_ROOT_SLUGS.has(slug)) {
      return null;
    }
    const snapshot = await loadVisibleSnapshot();
    const expectedPath = `/${slug}/`;
    const post = snapshot.posts.find(
      (item) => item.slug === slug && item.legacyPath === expectedPath
    );
    return post ? { data: projectPublicPostDetail(post) } : null;
  }

  async function getTeamMemberBySlug(slug) {
    const snapshot = await loadVisibleSnapshot();
    const expectedPath = `/team/${slug}/`;
    const member = snapshot.team.find(
      (item) => item.slug === slug && item.legacyPath === expectedPath
    );
    return member ? { data: projectPublicTeamMember(member) } : null;
  }

  async function findVisibleProductById(productId) {
    const snapshot = await loadVisibleSnapshot();
    const product = snapshot.products.find((item) => item.id === productId);
    return product
      ? { id: product.id, name: product.name, categorySlug: product.categorySlug }
      : null;
  }

  async function findVisibleCategoryBySlug(categorySlug) {
    const snapshot = await loadVisibleSnapshot();
    const category = snapshot.categories.find((item) => item.slug === categorySlug);
    return category ? { id: category.id, slug: category.slug, name: category.name } : null;
  }

  async function resolveRedirect(rawPath) {
    if (!cmsRepository || typeof cmsRepository.findRedirectByFromPath !== "function") {
      return null;
    }
    try {
      const rule = await cmsRepository.findRedirectByFromPath(rawPath);
      if (!rule || rule.fromPath === rule.toPath) {
        return null;
      }
      return {
        data: {
          fromPath: rule.fromPath,
          toPath: rule.toPath,
          statusCode: rule.statusCode || 308,
        },
      };
    } catch {
      throw new AppError({
        statusCode: 503,
        code: "SERVICE_UNAVAILABLE",
        message: "Redirect store is temporarily unavailable",
      });
    }
  }

  return {
    includePreview,
    getSettings,
    getPageByKey,
    listCategories,
    listProducts,
    getProductByPrefixAndSlug,
    findVisibleProductById,
    findVisibleCategoryBySlug,
    listPosts,
    getPostBySlug,
    getTeamMemberBySlug,
    resolveRedirect,
  };
}
