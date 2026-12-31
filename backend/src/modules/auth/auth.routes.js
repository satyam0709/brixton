import express from "express";
import { AppError } from "../../middleware/errors.js";
import {
  adminNoCacheHeaders,
  createAdminGuard,
} from "../../middleware/requireAdmin.js";
import {
  validateLoginPayload,
  validatePasswordResetConfirmPayload,
  validatePasswordResetRequestPayload,
  validatePasswordResetVerifyPayload,
  validateRevokeSessionsPayload,
} from "./auth.validation.js";
import {
  serializeClearedSessionCookie,
  serializeSessionCookie,
} from "./cookies.js";
import {
  verifyAdminOrigin,
  verifyLoginIntentHeader,
  verifyPasswordResetIntentHeader,
} from "./csrf.js";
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
  adminPasswordResetRateLimiter,
  sessionSecret,
  appOrigin,
  cookieSecure = true,
}) {
  const router = express.Router();
  const resetRateLimiter = adminPasswordResetRateLimiter || adminLoginRateLimiter;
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

  router.post(
    "/admin/password-reset/request",
    adminNoCacheHeaders,
    requireJsonContentType,
    (request, _response, next) => {
      try {
        verifyAdminOrigin(request, { appOrigin });
        verifyPasswordResetIntentHeader(request);
        next();
      } catch (error) {
        next(error);
      }
    },
    resetRateLimiter,
    async (request, response, next) => {
      try {
        const { email } = validatePasswordResetRequestPayload(request.body);
        const result = await authService.requestPasswordReset({
          email,
          ipHint: request.ip || request.socket?.remoteAddress || null,
        });
        response.status(200).json({
          data: {
            accepted: result.accepted,
            expiresInMinutes: result.expiresInMinutes,
            message:
              "If an active staff account matches that email, a password reset link has been sent.",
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

  router.post(
    "/admin/password-reset/verify",
    adminNoCacheHeaders,
    requireJsonContentType,
    (request, _response, next) => {
      try {
        verifyAdminOrigin(request, { appOrigin });
        verifyPasswordResetIntentHeader(request);
        next();
      } catch (error) {
        next(error);
      }
    },
    resetRateLimiter,
    async (request, response, next) => {
      try {
        const { token } = validatePasswordResetVerifyPayload(request.body);
        const result = await authService.verifyPasswordResetToken({ token });
        response.status(200).json({
          data: result,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    "/admin/password-reset/confirm",
    adminNoCacheHeaders,
    requireJsonContentType,
    (request, _response, next) => {
      try {
        verifyAdminOrigin(request, { appOrigin });
        verifyPasswordResetIntentHeader(request);
        next();
      } catch (error) {
        next(error);
      }
    },
    resetRateLimiter,
    async (request, response, next) => {
      try {
        const { token, password } = validatePasswordResetConfirmPayload(request.body);
        const result = await authService.confirmPasswordReset({ token, password });
        response.setHeader(
          "Set-Cookie",
          serializeClearedSessionCookie({ secure: cookieSecure })
        );
        response.status(200).json({
          data: {
            reset: result.reset,
            revokedSessions: result.revokedSessions,
            message: "Your password has been updated. Please sign in with your new password.",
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
