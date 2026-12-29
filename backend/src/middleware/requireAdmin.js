import {
  ADMIN_SESSION_COOKIE_NAME,
  parseCookies,
  serializeClearedSessionCookie,
} from "../modules/auth/cookies.js";
import { verifyAdminOrigin, verifyCsrfToken } from "../modules/auth/csrf.js";
import { roleHasPermission } from "../modules/auth/roles.js";
import { AppError } from "./errors.js";

export function adminNoCacheHeaders(_request, response, next) {
  response.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  response.setHeader("Pragma", "no-cache");
  response.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  next();
}

export function createAdminGuard({
  authService,
  sessionSecret,
  appOrigin,
  cookieSecure = true,
}) {
  async function requireAuth(request, response, next) {
    const cookies = parseCookies(request.headers.cookie);
    const rawToken = cookies[ADMIN_SESSION_COOKIE_NAME];
    const hasCookie = typeof rawToken === "string" && rawToken.length > 0;

    if (!hasCookie) {
      next(
        new AppError({
          statusCode: 401,
          code: "UNAUTHENTICATED",
          message: "Authentication required",
        })
      );
      return;
    }

    try {
      const authContext = await authService.authenticateSession(rawToken);
      if (!authContext) {
        response.setHeader(
          "Set-Cookie",
          serializeClearedSessionCookie({ secure: cookieSecure })
        );
        next(
          new AppError({
            statusCode: 401,
            code: "UNAUTHENTICATED",
            message: "Authentication required",
          })
        );
        return;
      }

      request.adminAuth = authContext;
      next();
    } catch (error) {
      next(error);
    }
  }

  function requireCsrf(request, _response, next) {
    try {
      verifyAdminOrigin(request, { appOrigin });
      const authContext = request.adminAuth;
      if (!authContext) {
        throw new AppError({
          statusCode: 401,
          code: "UNAUTHENTICATED",
          message: "Authentication required",
        });
      }

      const providedToken = request.get("x-csrf-token");
      const validToken = verifyCsrfToken({
        providedToken,
        sessionSecret,
        sessionId: authContext.session.id,
        csrfNonce: authContext.session.csrfNonce,
      });

      if (!validToken) {
        throw new AppError({
          statusCode: 403,
          code: "CSRF_TOKEN_INVALID",
          message: "Invalid or missing CSRF token",
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  }

  function requirePermission(permission) {
    return function checkPermission(request, _response, next) {
      const role = request.adminAuth?.user?.role;
      if (!roleHasPermission(role, permission)) {
        next(
          new AppError({
            statusCode: 403,
            code: "FORBIDDEN",
            message: "You do not have permission to perform this action",
          })
        );
        return;
      }
      next();
    };
  }

  return {
    requireAuth,
    requireCsrf,
    requirePermission,
  };
}
