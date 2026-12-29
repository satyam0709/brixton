import express from "express";
import { AppError } from "../../middleware/errors.js";
import {
  validateEmptyQuery,
  validatePageKeyParam,
  validatePostListQuery,
  validateProductListQuery,
  validateProductPathParams,
  validateSlugParam,
} from "./publicContent.validation.js";

const CANONICAL_PATH_PATTERN = /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*\/)?$/i;

function notFoundError(message) {
  return new AppError({
    statusCode: 404,
    code: "NOT_FOUND",
    message,
  });
}

function validateRedirectPathQuery(query) {
  const keys = Object.keys(query || {});
  if (keys.length !== 1 || keys[0] !== "path") {
    throw new AppError({
      statusCode: 422,
      code: "VALIDATION_ERROR",
      message: "Invalid request parameters",
      fields: [{ field: "path", message: "must be provided as a single query parameter" }],
    });
  }
  const raw = query.path;
  if (typeof raw !== "string") {
    throw new AppError({
      statusCode: 422,
      code: "VALIDATION_ERROR",
      message: "Invalid request parameters",
      fields: [{ field: "path", message: "must be a string" }],
    });
  }
  const normalized = raw.trim().toLowerCase();
  if (
    !normalized ||
    normalized.length > 260 ||
    normalized.includes("..") ||
    normalized.includes("\\") ||
    !CANONICAL_PATH_PATTERN.test(normalized)
  ) {
    throw new AppError({
      statusCode: 422,
      code: "VALIDATION_ERROR",
      message: "Invalid request parameters",
      fields: [{ field: "path", message: "must be a valid slash-bounded path" }],
    });
  }
  return normalized;
}

export function createPublicContentRouter({
  contentService,
  includePreview = false,
}) {
  const router = express.Router();

  if (includePreview) {
    router.use((_request, response, next) => {
      response.setHeader("Cache-Control", "no-store");
      next();
    });
  }

  router.get("/settings", async (request, response, next) => {
    try {
      validateEmptyQuery(request.query);
      const result = await contentService.getSettings();
      if (!result) {
        throw notFoundError("Settings not found");
      }
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get("/pages/:key", async (request, response, next) => {
    try {
      validateEmptyQuery(request.query);
      const key = validatePageKeyParam(request.params.key);
      const result = await contentService.getPageByKey(key);
      if (!result) {
        throw notFoundError("Page not found");
      }
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get("/categories", async (request, response, next) => {
    try {
      validateEmptyQuery(request.query);
      response.status(200).json(await contentService.listCategories());
    } catch (error) {
      next(error);
    }
  });

  router.get("/products", async (request, response, next) => {
    try {
      const params = validateProductListQuery(request.query);
      response.status(200).json(await contentService.listProducts(params));
    } catch (error) {
      next(error);
    }
  });

  router.get("/products/:prefix/:slug", async (request, response, next) => {
    try {
      validateEmptyQuery(request.query);
      const { prefix, slug } = validateProductPathParams(request.params);
      const result = await contentService.getProductByPrefixAndSlug(prefix, slug);
      if (!result) {
        throw notFoundError("Product not found");
      }
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get("/posts", async (request, response, next) => {
    try {
      const params = validatePostListQuery(request.query);
      response.status(200).json(await contentService.listPosts(params));
    } catch (error) {
      next(error);
    }
  });

  router.get("/posts/:slug", async (request, response, next) => {
    try {
      validateEmptyQuery(request.query);
      const slug = validateSlugParam(request.params.slug);
      const result = await contentService.getPostBySlug(slug);
      if (!result) {
        throw notFoundError("Post not found");
      }
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get("/team/:slug", async (request, response, next) => {
    try {
      validateEmptyQuery(request.query);
      const slug = validateSlugParam(request.params.slug);
      const result = await contentService.getTeamMemberBySlug(slug);
      if (!result) {
        throw notFoundError("Team member not found");
      }
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get("/redirects/resolve", async (request, response, next) => {
    try {
      const targetPath = validateRedirectPathQuery(request.query);
      const result = await contentService.resolveRedirect(targetPath);
      if (!result) {
        throw notFoundError("Redirect not found");
      }
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
