import fs from "node:fs";
import express from "express";
import mongoose from "mongoose";
import { checkDatabaseReadiness } from "./config/db.js";
import { getEnv } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errors.js";
import { createRateLimiter } from "./middleware/rateLimit.js";
import { requestIdMiddleware } from "./middleware/requestId.js";
import { createAuthRepository } from "./modules/auth/auth.repository.js";
import { createAuthRouter } from "./modules/auth/auth.routes.js";
import { createAuthService } from "./modules/auth/auth.service.js";
import { createCatalogueStore } from "./modules/catalogue/catalogueStore.js";
import { createCmsRepository } from "./modules/cms/cms.repository.js";
import { createCmsRouter } from "./modules/cms/cms.routes.js";
import { createCmsService } from "./modules/cms/cms.service.js";
import { createMongoCatalogueStore } from "./modules/cms/mongoCatalogueStore.js";
import { createPublicContentRouter } from "./modules/content/publicContent.routes.js";
import { createPublicContentService } from "./modules/content/publicContent.service.js";
import { createEnquiryRepository } from "./modules/enquiries/enquiry.repository.js";
import { createEnquiryRouter } from "./modules/enquiries/enquiry.routes.js";
import { createEnquiryService } from "./modules/enquiries/enquiry.service.js";
import { createMailTransport } from "./modules/mail/mailTransport.js";
import {
  createMediaService,
  resolveSafeUploadPath,
} from "./modules/media/media.service.js";

const UPLOAD_MIME_BY_EXTENSION = {
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
};

function resolveOptions(options = {}) {
  const baseEnv = getEnv();
  const hasExplicitCatalogueFile = Object.prototype.hasOwnProperty.call(
    options,
    "catalogueFile"
  );
  const {
    databaseConnection,
    catalogueStore,
    cmsRepository,
    cmsService,
    mediaService,
    enquiryRepository,
    enquiryRateLimiter,
    authRepository,
    authService,
    adminLoginRateLimiter,
    adminPasswordResetRateLimiter,
    mailTransport,
    authNowFn,
    onEnquiryCreated = null,
    readinessCheck,
    dbReadinessTimeoutMs = 1500,
    ...envOverrides
  } = options;

  const env = {
    ...baseEnv,
    ...envOverrides,
  };

  if (env.nodeEnv === "production" && env.allowPreviewContent) {
    throw new Error("Preview content cannot be enabled in production");
  }

  const resolvedDatabaseConnection = databaseConnection || mongoose.connection;
  const resolvedCmsRepository = cmsRepository || createCmsRepository();
  const useFileStore =
    !catalogueStore && (hasExplicitCatalogueFile || env.contentStoreMode === "file");

  const resolvedStore = catalogueStore
    ? catalogueStore
    : useFileStore
      ? createCatalogueStore({
          catalogueFile: env.catalogueFile,
          nodeEnv: env.nodeEnv,
          allowPreviewContent: env.allowPreviewContent,
        })
      : createMongoCatalogueStore({
          cmsRepository: resolvedCmsRepository,
          databaseConnection: resolvedDatabaseConnection,
        });

  const resolvedEnquiryRepository =
    enquiryRepository || createEnquiryRepository();

  const resolvedRateLimiter =
    enquiryRateLimiter ||
    createRateLimiter({
      windowMs: env.enquiryRateLimitWindowMs,
      max: env.enquiryRateLimitMax,
    });

  const resolvedMailTransport = mailTransport || createMailTransport(env);
  const resolvedAuthRepository = authRepository || createAuthRepository();
  const resolvedAuthService =
    authService ||
    createAuthService({
      authRepository: resolvedAuthRepository,
      databaseConnection: resolvedDatabaseConnection,
      sessionSecret: env.sessionSecret,
      sessionTtlMs: env.adminSessionTtlMs,
      sessionIdleTtlMs: env.adminSessionIdleTtlMs,
      loginRateLimitWindowMs: env.adminLoginRateLimitWindowMs,
      loginRateLimitMax: env.adminLoginRateLimitMax,
      mailTransport: resolvedMailTransport,
      mailFrom: env.mailFrom,
      appOrigin: env.appOrigin,
      ...(authNowFn ? { nowFn: authNowFn } : {}),
    });

  const resolvedAdminLoginRateLimiter =
    adminLoginRateLimiter ||
    createRateLimiter({
      windowMs: env.adminLoginRateLimitWindowMs,
      max: env.adminLoginRateLimitMax,
      ...(authNowFn ? { nowFn: authNowFn } : {}),
    });

  const resolvedAdminPasswordResetRateLimiter =
    adminPasswordResetRateLimiter ||
    createRateLimiter({
      windowMs: env.adminLoginRateLimitWindowMs,
      max: 10,
      ...(authNowFn ? { nowFn: authNowFn } : {}),
    });

  const resolvedCmsService =
    cmsService ||
    createCmsService({
      cmsRepository: resolvedCmsRepository,
      catalogueStore: resolvedStore,
      databaseConnection: resolvedDatabaseConnection,
    });

  const resolvedMediaService =
    mediaService ||
    createMediaService({
      cmsRepository: resolvedCmsRepository,
      uploadDir: env.mediaUploadDir,
      maxBytes: env.mediaUploadMaxBytes,
      databaseConnection: resolvedDatabaseConnection,
    });

  return {
    env,
    databaseConnection: resolvedDatabaseConnection,
    catalogueStore: resolvedStore,
    cmsRepository: resolvedCmsRepository,
    cmsService: resolvedCmsService,
    mediaService: resolvedMediaService,
    enquiryRepository: resolvedEnquiryRepository,
    enquiryRateLimiter: resolvedRateLimiter,
    authService: resolvedAuthService,
    adminLoginRateLimiter: resolvedAdminLoginRateLimiter,
    adminPasswordResetRateLimiter: resolvedAdminPasswordResetRateLimiter,
    onEnquiryCreated,
    readinessCheck,
    dbReadinessTimeoutMs,
  };
}

export function createApp(options = {}) {
  const {
    env,
    databaseConnection,
    catalogueStore,
    cmsRepository,
    cmsService,
    mediaService,
    enquiryRepository,
    enquiryRateLimiter,
    authService,
    adminLoginRateLimiter,
    adminPasswordResetRateLimiter,
    onEnquiryCreated,
    readinessCheck,
    dbReadinessTimeoutMs,
  } = resolveOptions(options);
  const application = express();

  application.disable("x-powered-by");
  if (env.nodeEnv === "production") {
    application.set("trust proxy", 1);
  }
  application.use((_request, response, next) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("X-Frame-Options", "DENY");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    response.setHeader("Cross-Origin-Resource-Policy", "same-site");
    next();
  });
  application.use(requestIdMiddleware);

  application.get("/media/uploads/:fileName", (request, response, next) => {
    const fileName = String(request.params.fileName || "");
    const filePath = resolveSafeUploadPath(env.mediaUploadDir, fileName);
    if (!filePath || !fs.existsSync(filePath)) {
      response.status(404).end();
      return;
    }
    const extension = fileName.split(".").pop().toLowerCase();
    const mimeType = UPLOAD_MIME_BY_EXTENSION[extension] || "application/octet-stream";
    response.setHeader("Content-Type", mimeType);
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Content-Security-Policy", "default-src 'none'");
    response.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    const stream = fs.createReadStream(filePath);
    stream.on("error", next);
    stream.pipe(response);
  });

  application.use(
    "/api/v1/admin/media",
    express.raw({
      type: ["image/webp", "image/png", "image/jpeg", "image/jpg"],
      limit: env.mediaUploadMaxBytes,
    })
  );
  application.use("/api/v1/enquiries", express.json({ limit: env.enquiryBodyLimit }));
  application.use("/api/v1/admin/session", express.json({ limit: "16kb" }));
  application.use("/api/v1/admin", express.json({ limit: "256kb" }));
  application.use(express.json({ limit: env.jsonBodyLimit }));
  application.use(
    express.urlencoded({ extended: false, limit: env.jsonBodyLimit })
  );

  application.get("/api/v1/health", (_request, response) => {
    response.status(200).json({
      data: {
        status: "ok",
        service: "brixton-power-backend",
        timestamp: new Date().toISOString(),
      },
    });
  });

  application.get("/api/v1/ready", async (request, response) => {
    const dbStatus = readinessCheck
      ? await readinessCheck()
      : await checkDatabaseReadiness(databaseConnection, {
          timeoutMs: dbReadinessTimeoutMs,
        });
    const storeStatus = catalogueStore.checkReadiness();

    if (dbStatus.ready && storeStatus.ready) {
      response.status(200).json({
        data: {
          status: "ready",
          service: "brixton-power-backend",
          contentStage: storeStatus.stage,
          checks: {
            database: dbStatus.status,
            catalogueStore: storeStatus.status,
          },
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    response.status(503).json({
      error: {
        code: "SERVICE_UNAVAILABLE",
        message: "Service dependencies are not ready",
        details: {
          database: dbStatus.status,
          catalogueStore: storeStatus.status,
        },
        requestId: request.id,
      },
    });
  });

  const contentService = createPublicContentService({
    catalogueStore,
    cmsRepository,
    nodeEnv: env.nodeEnv,
    allowPreviewContent: env.allowPreviewContent,
  });
  const includePreview =
    Boolean(env.allowPreviewContent) && env.nodeEnv !== "production";

  application.use(
    "/api/v1",
    createPublicContentRouter({ contentService, includePreview })
  );

  const enquiryService = createEnquiryService({
    enquiryRepository,
    contentService,
    databaseConnection,
    onEnquiryCreated,
  });

  application.use(
    "/api/v1",
    createEnquiryRouter({
      enquiryService,
      enquiryRateLimiter,
      appOrigin: env.appOrigin,
      nodeEnv: env.nodeEnv,
    })
  );

  application.use(
    "/api/v1",
    createCmsRouter({
      cmsService,
      mediaService,
      authService,
      sessionSecret: env.sessionSecret,
      appOrigin: env.appOrigin,
      cookieSecure: env.adminCookieSecure,
    })
  );

  application.use(
    "/api/v1",
    createAuthRouter({
      authService,
      adminLoginRateLimiter,
      adminPasswordResetRateLimiter,
      sessionSecret: env.sessionSecret,
      appOrigin: env.appOrigin,
      cookieSecure: env.adminCookieSecure,
    })
  );

  application.use(notFoundHandler);
  application.use(errorHandler);

  return application;
}

export const app = createApp();
export default app;
