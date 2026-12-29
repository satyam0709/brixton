import express from "express";
import { AppError } from "../../middleware/errors.js";
import {
  adminNoCacheHeaders,
  createAdminGuard,
} from "../../middleware/requireAdmin.js";
import { PERMISSIONS } from "../auth/roles.js";
import {
  validateCategoryPayload,
  validateEnquiryStatusPayload,
  validateIdParam,
  validateMediaAltPayload,
  validatePagePayload,
  validatePostPayload,
  validateProductPayload,
  validateReorderPayload,
  validateSettingsPayload,
} from "./cms.validation.js";

function requireJsonContentType(request, _response, next) {
  if (!request.is("application/json")) {
    next(
      new AppError({
        statusCode: 415,
        code: "UNSUPPORTED_MEDIA_TYPE",
        message: "Content-Type must be application/json",
      })
    );
    return;
  }
  next();
}

function parseOptionalVersionHeaderOrQuery(request) {
  const raw = request.get("if-match") || request.query?.expectedVersion;
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return null;
  }
  const cleaned = String(raw).replaceAll('"', "").trim();
  const parsed = Number(cleaned);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new AppError({
      statusCode: 422,
      code: "VALIDATION_ERROR",
      message: "expectedVersion must be a positive integer",
    });
  }
  return parsed;
}

export function createCmsRouter({
  cmsService,
  mediaService,
  authService,
  sessionSecret,
  appOrigin,
  cookieSecure = true,
}) {
  const router = express.Router();
  const { requireAuth, requireCsrf, requirePermission } = createAdminGuard({
    authService,
    sessionSecret,
    appOrigin,
    cookieSecure,
  });

  router.get(
    "/admin/categories",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.CATALOGUE_READ),
    async (_request, response, next) => {
      try {
        response.status(200).json(await cmsService.listCategories());
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    "/admin/categories/reorder",
    adminNoCacheHeaders,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const { ids } = validateReorderPayload(request.body);
        response.status(200).json(await cmsService.reorderCategories(ids, request.adminAuth.user));
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/admin/categories/:id",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.CATALOGUE_READ),
    async (request, response, next) => {
      try {
        const id = validateIdParam(request.params.id);
        response.status(200).json(await cmsService.getCategory(id));
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    "/admin/categories",
    adminNoCacheHeaders,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const payload = validateCategoryPayload(request.body, { isUpdate: false });
        response.status(201).json(await cmsService.createCategory(payload, request.adminAuth.user));
      } catch (error) {
        next(error);
      }
    }
  );

  router.patch(
    "/admin/categories/:id",
    adminNoCacheHeaders,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const id = validateIdParam(request.params.id);
        const payload = validateCategoryPayload(request.body, { isUpdate: true });
        response
          .status(200)
          .json(await cmsService.updateCategory(id, payload, request.adminAuth.user));
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    "/admin/categories/:id",
    adminNoCacheHeaders,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const id = validateIdParam(request.params.id);
        const expectedVersion = parseOptionalVersionHeaderOrQuery(request);
        response
          .status(200)
          .json(await cmsService.deleteCategory(id, expectedVersion, request.adminAuth.user));
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/admin/products",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.CATALOGUE_READ),
    async (request, response, next) => {
      try {
        const category = typeof request.query.category === "string" ? request.query.category : null;
        const status = typeof request.query.status === "string" ? request.query.status : null;
        response.status(200).json(await cmsService.listProducts({ category, status }));
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    "/admin/products/reorder",
    adminNoCacheHeaders,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const { ids } = validateReorderPayload(request.body);
        response.status(200).json(await cmsService.reorderProducts(ids, request.adminAuth.user));
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/admin/products/:id",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.CATALOGUE_READ),
    async (request, response, next) => {
      try {
        const id = validateIdParam(request.params.id);
        response.status(200).json(await cmsService.getProduct(id));
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    "/admin/products",
    adminNoCacheHeaders,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const payload = validateProductPayload(request.body, { isUpdate: false });
        response.status(201).json(await cmsService.createProduct(payload, request.adminAuth.user));
      } catch (error) {
        next(error);
      }
    }
  );

  router.patch(
    "/admin/products/:id",
    adminNoCacheHeaders,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const id = validateIdParam(request.params.id);
        const payload = validateProductPayload(request.body, { isUpdate: true });
        response.status(200).json(await cmsService.updateProduct(id, payload, request.adminAuth.user));
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    "/admin/products/:id",
    adminNoCacheHeaders,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const id = validateIdParam(request.params.id);
        const expectedVersion = parseOptionalVersionHeaderOrQuery(request);
        response
          .status(200)
          .json(await cmsService.deleteProduct(id, expectedVersion, request.adminAuth.user));
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/admin/posts",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.CATALOGUE_READ),
    async (request, response, next) => {
      try {
        const status = typeof request.query.status === "string" ? request.query.status : null;
        response.status(200).json(await cmsService.listPosts({ status }));
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/admin/posts/:id",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.CATALOGUE_READ),
    async (request, response, next) => {
      try {
        const id = validateIdParam(request.params.id);
        response.status(200).json(await cmsService.getPost(id));
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    "/admin/posts",
    adminNoCacheHeaders,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const payload = validatePostPayload(request.body, { isUpdate: false });
        response.status(201).json(await cmsService.createPost(payload, request.adminAuth.user));
      } catch (error) {
        next(error);
      }
    }
  );

  router.patch(
    "/admin/posts/:id",
    adminNoCacheHeaders,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const id = validateIdParam(request.params.id);
        const payload = validatePostPayload(request.body, { isUpdate: true });
        response.status(200).json(await cmsService.updatePost(id, payload, request.adminAuth.user));
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    "/admin/posts/:id",
    adminNoCacheHeaders,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const id = validateIdParam(request.params.id);
        const expectedVersion = parseOptionalVersionHeaderOrQuery(request);
        response
          .status(200)
          .json(await cmsService.deletePost(id, expectedVersion, request.adminAuth.user));
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/admin/pages",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.CATALOGUE_READ),
    async (_request, response, next) => {
      try {
        response.status(200).json(await cmsService.listPages());
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/admin/pages/:key",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.CATALOGUE_READ),
    async (request, response, next) => {
      try {
        response
          .status(200)
          .json(await cmsService.getPage(String(request.params.key || "").toLowerCase()));
      } catch (error) {
        next(error);
      }
    }
  );

  router.patch(
    "/admin/pages/:key",
    adminNoCacheHeaders,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const key = String(request.params.key || "").toLowerCase();
        const payload = validatePagePayload(key, request.body);
        response.status(200).json(await cmsService.savePage(key, payload, request.adminAuth.user));
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/admin/settings",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.SETTINGS_WRITE),
    async (_request, response, next) => {
      try {
        response.status(200).json(await cmsService.getSettings());
      } catch (error) {
        next(error);
      }
    }
  );

  router.patch(
    "/admin/settings",
    adminNoCacheHeaders,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.SETTINGS_WRITE),
    async (request, response, next) => {
      try {
        const payload = validateSettingsPayload(request.body);
        response.status(200).json(await cmsService.saveSettings(payload, request.adminAuth.user));
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/admin/enquiries",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.ENQUIRIES_READ),
    async (request, response, next) => {
      try {
        response.status(200).json(
          await cmsService.listEnquiries({
            status: typeof request.query.status === "string" ? request.query.status : null,
            source: typeof request.query.source === "string" ? request.query.source : null,
            search: typeof request.query.search === "string" ? request.query.search : null,
            page: request.query.page,
            limit: request.query.limit,
          })
        );
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/admin/enquiries/:id",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.ENQUIRIES_READ),
    async (request, response, next) => {
      try {
        const id = validateIdParam(request.params.id);
        response.status(200).json(await cmsService.getEnquiry(id));
      } catch (error) {
        next(error);
      }
    }
  );

  router.patch(
    "/admin/enquiries/:id",
    adminNoCacheHeaders,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.ENQUIRIES_WRITE),
    async (request, response, next) => {
      try {
        const id = validateIdParam(request.params.id);
        const payload = validateEnquiryStatusPayload(request.body);
        response
          .status(200)
          .json(await cmsService.updateEnquiryStatus(id, payload, request.adminAuth.user));
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/admin/media",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.CATALOGUE_READ),
    async (request, response, next) => {
      try {
        response.status(200).json(
          await mediaService.listMedia({
            page: request.query.page,
            limit: request.query.limit,
          })
        );
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    "/admin/media",
    adminNoCacheHeaders,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const contentType = request.get("content-type") || "";
        const baseMime = contentType.split(";")[0].trim().toLowerCase();
        if (!["image/webp", "image/png", "image/jpeg", "image/jpg"].includes(baseMime)) {
          throw new AppError({
            statusCode: 415,
            code: "UNSUPPORTED_MEDIA_TYPE",
            message: "Only WebP, PNG, and JPEG image uploads are allowed",
          });
        }
        const rawAlt = request.get("x-media-alt") || "";
        const result = await mediaService.uploadMedia({
          buffer: request.body,
          contentType,
          alt: rawAlt,
          actor: request.adminAuth.user,
        });
        response.status(201).json(result);
      } catch (error) {
        next(error);
      }
    }
  );

  router.patch(
    "/admin/media/:id",
    adminNoCacheHeaders,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const id = validateIdParam(request.params.id);
        const payload = validateMediaAltPayload(request.body);
        response.status(200).json(
          await mediaService.updateMediaAlt({
            id,
            alt: payload.alt,
            expectedVersion: payload.expectedVersion,
            actor: request.adminAuth.user,
          })
        );
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    "/admin/media/:id",
    adminNoCacheHeaders,
    requireAuth,
    requireCsrf,
    requirePermission(PERMISSIONS.CATALOGUE_WRITE),
    async (request, response, next) => {
      try {
        const id = validateIdParam(request.params.id);
        response.status(200).json(
          await mediaService.deleteMedia({
            id,
            actor: request.adminAuth.user,
          })
        );
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/admin/redirects",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.CATALOGUE_READ),
    async (_request, response, next) => {
      try {
        response.status(200).json(await cmsService.listRedirects());
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/admin/history",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.SESSION_READ),
    async (request, response, next) => {
      try {
        response.status(200).json(
          await cmsService.listHistory({
            actor: request.adminAuth.user,
            entityType: typeof request.query.entityType === "string" ? request.query.entityType : null,
            entityId: typeof request.query.entityId === "string" ? request.query.entityId : null,
            page: request.query.page,
            limit: request.query.limit,
          })
        );
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
