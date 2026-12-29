import express from "express";
import { AppError } from "../../middleware/errors.js";
import {
  adminNoCacheHeaders,
  createAdminGuard,
} from "../../middleware/requireAdmin.js";
import { validateLoginPayload, validateRevokeSessionsPayload } from "./auth.validation.js";
import {
  serializeClearedSessionCookie,
  serializeSessionCookie,
} from "./cookies.js";
import { verifyAdminOrigin, verifyLoginIntentHeader } from "./csrf.js";
import { PERMISSIONS } from "./roles.js";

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

export function createAuthRouter({
  authService,
  adminLoginRateLimiter,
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

  router.post(
    "/admin/session",
    adminNoCacheHeaders,
    requireJsonContentType,
    (request, _response, next) => {
      try {
        verifyAdminOrigin(request, { appOrigin });
        verifyLoginIntentHeader(request);
        next();
      } catch (error) {
        next(error);
      }
    },
    adminLoginRateLimiter,
    async (request, response, next) => {
      try {
        const credentials = validateLoginPayload(request.body);
        const result = await authService.login({
          email: credentials.email,
          password: credentials.password,
          userAgent: request.get("user-agent") || "",
        });
        response.setHeader(
          "Set-Cookie",
          serializeSessionCookie(result.rawToken, {
            maxAgeSeconds: result.maxAgeSeconds,
            secure: cookieSecure,
          })
        );
        response.status(200).json({
          data: {
            user: result.user,
            csrfToken: result.csrfToken,
            expiresAt: result.expiresAt,
          },
        });
      } catch (error) {
        if (error?.retryAfterSeconds) {
          response.setHeader("Retry-After", String(error.retryAfterSeconds));
        }
        next(error);
      }
    }
  );

  router.get(
    "/admin/session",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.SESSION_READ),
    (request, response) => {
      response.status(200).json({
        data: {
          user: request.adminAuth.user,
          csrfToken: request.adminAuth.csrfToken,
          expiresAt: request.adminAuth.session.expiresAt,
        },
      });
    }
  );

  router.delete(
    "/admin/session",
    adminNoCacheHeaders,
    requireAuth,
    requireCsrf,
    async (request, response, next) => {
      try {
        await authService.logout(request.adminAuth.session.id);
        response.setHeader(
          "Set-Cookie",
          serializeClearedSessionCookie({ secure: cookieSecure })
        );
        response.status(200).json({
          data: {
            loggedOut: true,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/admin/access",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.SESSION_READ),
    (request, response) => {
      response.status(200).json({
        data: authService.getAccessSummary(request.adminAuth.user),
      });
    }
  );

  router.get(
    "/admin/users",
    adminNoCacheHeaders,
    requireAuth,
    requirePermission(PERMISSIONS.USERS_MANAGE),
    async (_request, response, next) => {
      try {
        const users = await authService.listStaffUsers();
        response.status(200).json({
          data: users,
          meta: {
            total: users.length,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    "/admin/sessions/revoke-all",
    adminNoCacheHeaders,
    requireJsonContentType,
    requireAuth,
    requireCsrf,
    async (request, response, next) => {
      try {
        const payload = validateRevokeSessionsPayload(request.body);
        const result = await authService.revokeSessions({
          actorUser: request.adminAuth.user,
          targetUserId: payload.userId,
        });
        if (result.revokedSelf) {
          response.setHeader(
            "Set-Cookie",
            serializeClearedSessionCookie({ secure: cookieSecure })
          );
        }
        response.status(200).json({
          data: {
            revokedCount: result.revokedCount,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.use("/admin", adminNoCacheHeaders, requireAuth, (_request, _response, next) => {
    next();
  });

  return router;
}
