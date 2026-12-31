import crypto from "node:crypto";
import { AppError } from "../../middleware/errors.js";
import { buildPasswordResetEmail } from "../mail/mailTemplates.js";
import { serializeAdminUser } from "./adminUser.model.js";
import { hashSessionToken } from "./auth.repository.js";
import { deriveCsrfToken } from "./csrf.js";
import {
  hashPassword,
  validatePasswordStrength,
  verifyDummyPassword,
  verifyPassword,
} from "./password.js";
import { PERMISSIONS, roleHasPermission } from "./roles.js";

const MODULE_DEFINITIONS = Object.freeze([
  {
    key: "categories",
    label: "Categories",
    href: "/admin/categories/",
    requiredPermission: PERMISSIONS.CATALOGUE_WRITE,
    availableInPhase: 16,
    description: "Create, reorder, and safely manage catalogue categories.",
  },
  {
    key: "products",
    label: "Products",
    href: "/admin/products/",
    requiredPermission: PERMISSIONS.CATALOGUE_WRITE,
    availableInPhase: 16,
    description: "Edit product details, variants, sections, drafts, and publishing.",
  },
  {
    key: "posts",
    label: "Blog Posts",
    href: "/admin/posts/",
    requiredPermission: PERMISSIONS.CATALOGUE_WRITE,
    availableInPhase: 16,
    description: "Draft and publish technical articles with verified dates.",
  },
  {
    key: "pages",
    label: "Pages & Sections",
    href: "/admin/pages/",
    requiredPermission: PERMISSIONS.CATALOGUE_WRITE,
    availableInPhase: 16,
    description: "Update structured Home, About, Blogs, and Contact page content.",
  },
  {
    key: "media",
    label: "Media Library",
    href: "/admin/media/",
    requiredPermission: PERMISSIONS.CATALOGUE_WRITE,
    availableInPhase: 16,
    description: "Upload validated WebP, PNG, and JPEG assets with reference protection.",
  },
  {
    key: "settings",
    label: "Site Settings",
    href: "/admin/settings/",
    requiredPermission: PERMISSIONS.SETTINGS_WRITE,
    availableInPhase: 16,
    description: "Manage public contact channels, navigation, and footer copy.",
  },
  {
    key: "enquiries",
    label: "Enquiries",
    href: "/admin/enquiries/",
    requiredPermission: PERMISSIONS.ENQUIRIES_READ,
    availableInPhase: 16,
    description: "Review submitted buyer enquiries and update workflow status.",
  },
  {
    key: "history",
    label: "Change History",
    href: "/admin/history/",
    requiredPermission: PERMISSIONS.SESSION_READ,
    availableInPhase: 16,
    description: "Inspect revision audit logs across permitted CMS modules.",
  },
  {
    key: "staff",
    label: "Staff Access",
    href: "/admin/",
    requiredPermission: PERMISSIONS.USERS_MANAGE,
    availableInPhase: 15,
    description: "Inspect provisioned staff accounts and manage session access.",
  },
]);

function normalizeUserAgentHint(userAgent) {
  if (typeof userAgent !== "string" || userAgent.trim() === "") {
    return null;
  }
  return userAgent.replace(/[\x00-\x1F\x7F]/g, "").trim().slice(0, 120) || null;
}

export function createAuthService({
  authRepository,
  databaseConnection,
  sessionSecret,
  sessionTtlMs = 28800000,
  sessionIdleTtlMs = 3600000,
  loginRateLimitWindowMs = 900000,
  loginRateLimitMax = 5,
  passwordResetTtlMs = 900000,
  mailTransport = null,
  mailFrom = "no-reply@brixtonpower.in",
  appOrigin = "http://localhost:3000",
  maxTrackedEmails = 5000,
  nowFn = () => Date.now(),
}) {
  const failedEmailAttempts = new Map();
  const resetEmailAttempts = new Map();

  function assertDatabaseReady() {
    if (!databaseConnection || databaseConnection.readyState !== 1) {
      throw new AppError({
        statusCode: 503,
        code: "SERVICE_UNAVAILABLE",
        message: "Authentication store is currently unavailable",
      });
    }
  }

  function pruneExpiredBuckets(now) {
    for (const [key, bucket] of failedEmailAttempts.entries()) {
      if (bucket.resetAt <= now) {
        failedEmailAttempts.delete(key);
      }
    }
  }

  function checkEmailThrottle(email, now) {
    const bucket = failedEmailAttempts.get(email);
    if (!bucket) {
      return;
    }
    if (bucket.resetAt <= now) {
      failedEmailAttempts.delete(email);
      return;
    }
    if (bucket.count >= loginRateLimitMax) {
      const error = new AppError({
        statusCode: 429,
        code: "RATE_LIMITED",
        message: "Too many login attempts. Please try again later.",
      });
      error.retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      throw error;
    }
  }

  function recordFailedAttempt(email, now) {
    let bucket = failedEmailAttempts.get(email);
    if (!bucket || bucket.resetAt <= now) {
      if (failedEmailAttempts.size >= maxTrackedEmails) {
        pruneExpiredBuckets(now);
      }
      if (failedEmailAttempts.size >= maxTrackedEmails) {
        const oldestKey = failedEmailAttempts.keys().next().value;
        if (oldestKey !== undefined) {
          failedEmailAttempts.delete(oldestKey);
        }
      }
      bucket = { count: 0, resetAt: now + loginRateLimitWindowMs };
      failedEmailAttempts.set(email, bucket);
    }
    bucket.count += 1;
  }

  async function login({ email, password, userAgent = "" }) {
    assertDatabaseReady();
    const nowMs = nowFn();
    const normalizedEmail = String(email || "").trim().toLowerCase();
    checkEmailThrottle(normalizedEmail, nowMs);

    const userRecord = await authRepository.findUserByEmailWithHash(normalizedEmail);
    if (!userRecord || userRecord.active !== true) {
      await verifyDummyPassword(password);
      recordFailedAttempt(normalizedEmail, nowMs);
      throw new AppError({
        statusCode: 401,
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password",
      });
    }

    const passwordMatches = await verifyPassword(password, userRecord.passwordHash);
    if (!passwordMatches) {
      recordFailedAttempt(normalizedEmail, nowMs);
      throw new AppError({
        statusCode: 401,
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password",
      });
    }

    failedEmailAttempts.delete(normalizedEmail);

    const nowDate = new Date(nowMs);
    const expiresAt = new Date(nowMs + sessionTtlMs);
    const effectiveIdleMs = Math.min(sessionIdleTtlMs, sessionTtlMs);
    const idleExpiresAt = new Date(nowMs + effectiveIdleMs);
    const rawToken = crypto.randomBytes(32).toString("base64url");
    const tokenHash = hashSessionToken(rawToken);
    const csrfNonce = crypto.randomBytes(24).toString("base64url");

    const sessionRecord = await authRepository.createSession({
      userId: userRecord.id,
      tokenHash,
      csrfNonce,
      expiresAt,
      idleExpiresAt,
      lastSeenAt: nowDate,
      userAgentHint: normalizeUserAgentHint(userAgent),
    });

    await authRepository.updateUserLastLogin(userRecord.id, nowDate);
    const user = serializeAdminUser({ ...userRecord, lastLoginAt: nowDate });
    const csrfToken = deriveCsrfToken({
      sessionSecret,
      sessionId: sessionRecord.id,
      csrfNonce: sessionRecord.csrfNonce,
    });

    return {
      rawToken,
      maxAgeSeconds: Math.floor(sessionTtlMs / 1000),
      user,
      csrfToken,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async function authenticateSession(rawToken, { touch = true } = {}) {
    if (typeof rawToken !== "string" || rawToken.trim().length < 20) {
      return null;
    }
    assertDatabaseReady();

    const nowMs = nowFn();
    const tokenHash = hashSessionToken(rawToken.trim());
    const sessionRecord = await authRepository.findSessionByTokenHash(tokenHash);
    if (!sessionRecord) {
      return null;
    }

    const expiresMs = new Date(sessionRecord.expiresAt).getTime();
    const idleExpiresMs = new Date(sessionRecord.idleExpiresAt).getTime();
    if (
      !Number.isFinite(expiresMs) ||
      !Number.isFinite(idleExpiresMs) ||
      expiresMs <= nowMs ||
      idleExpiresMs <= nowMs
    ) {
      await authRepository.deleteSessionById(sessionRecord.id);
      return null;
    }

    const user = await authRepository.findUserById(sessionRecord.userId);
    if (!user || user.active !== true) {
      await authRepository.deleteSessionById(sessionRecord.id);
      return null;
    }

    if (touch) {
      const nextIdleMs = Math.min(expiresMs, nowMs + Math.min(sessionIdleTtlMs, sessionTtlMs));
      await authRepository.touchSession(sessionRecord.id, {
        lastSeenAt: new Date(nowMs),
        idleExpiresAt: new Date(nextIdleMs),
      });
    }

    const csrfToken = deriveCsrfToken({
      sessionSecret,
      sessionId: sessionRecord.id,
      csrfNonce: sessionRecord.csrfNonce,
    });

    return {
      user,
      session: {
        id: sessionRecord.id,
        csrfNonce: sessionRecord.csrfNonce,
        expiresAt: new Date(expiresMs).toISOString(),
      },
      csrfToken,
    };
  }

  async function logout(sessionId) {
    assertDatabaseReady();
    if (!sessionId) {
      return 0;
    }
    return authRepository.deleteSessionById(sessionId);
  }

  async function listStaffUsers() {
    assertDatabaseReady();
    return authRepository.listUsers();
  }

  function getAccessSummary(user) {
    return {
      role: user.role,
      permissions: user.permissions,
      modules: MODULE_DEFINITIONS.map((moduleItem) => ({
        key: moduleItem.key,
        label: moduleItem.label,
        href: moduleItem.href,
        description: moduleItem.description,
        availableInPhase: moduleItem.availableInPhase,
        authorized: roleHasPermission(user.role, moduleItem.requiredPermission),
      })),
    };
  }

  async function revokeSessions({ actorUser, targetUserId = null }) {
    assertDatabaseReady();
    const resolvedTarget = targetUserId || actorUser.id;
    const isSelf = resolvedTarget === actorUser.id;
    if (!isSelf && !roleHasPermission(actorUser.role, PERMISSIONS.USERS_MANAGE)) {
      throw new AppError({
        statusCode: 403,
        code: "FORBIDDEN",
        message: "You do not have permission to revoke another user's sessions",
      });
    }

    const revokedCount = await authRepository.deleteSessionsForUser(resolvedTarget);
    return {
      revokedCount,
      revokedSelf: isSelf,
    };
  }

  function maskEmailForHint(email) {
    const normalized = String(email || "").trim().toLowerCase();
    const parts = normalized.split("@");
    if (parts.length !== 2) {
      return "staff account";
    }
    const [local, domain] = parts;
    const prefix = local.slice(0, Math.min(2, local.length));
    return `${prefix}***@${domain}`;
  }

  function checkResetEmailThrottle(email, now) {
    const bucket = resetEmailAttempts.get(email);
    if (!bucket) {
      return;
    }
    if (bucket.resetAt <= now) {
      resetEmailAttempts.delete(email);
      return;
    }
    if (bucket.count >= 3) {
      const error = new AppError({
        statusCode: 429,
        code: "RATE_LIMITED",
        message: "Too many password reset requests. Please try again later.",
      });
      error.retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      throw error;
    }
  }

  function recordResetAttempt(email, now) {
    let bucket = resetEmailAttempts.get(email);
    if (!bucket || bucket.resetAt <= now) {
      if (resetEmailAttempts.size >= maxTrackedEmails) {
        for (const [key, item] of resetEmailAttempts.entries()) {
          if (item.resetAt <= now) {
            resetEmailAttempts.delete(key);
          }
        }
      }
      bucket = { count: 0, resetAt: now + loginRateLimitWindowMs };
      resetEmailAttempts.set(email, bucket);
    }
    bucket.count += 1;
  }

  async function requestPasswordReset({ email, ipHint = null }) {
    assertDatabaseReady();
    const now = nowFn();
    const nowDate = new Date(now);
    const normalizedEmail = String(email || "").trim().toLowerCase();

    checkResetEmailThrottle(normalizedEmail, now);
    recordResetAttempt(normalizedEmail, now);

    const userRecord = await authRepository.findUserByEmailWithHash(normalizedEmail);
    if (!userRecord || !userRecord.active) {
      await verifyDummyPassword("password-reset-timing-pad");
      return {
        accepted: true,
        expiresInMinutes: Math.round(passwordResetTtlMs / 60000),
      };
    }

    const rawToken = crypto.randomBytes(32).toString("base64url");
    const tokenHash = hashSessionToken(rawToken);
    const expiresAt = new Date(now + passwordResetTtlMs);
    const safeIpHint =
      typeof ipHint === "string" && ipHint.trim()
        ? ipHint.replace(/[\x00-\x1F\x7F]/g, "").trim().slice(0, 64)
        : null;

    await authRepository.invalidatePasswordResetsForUser(userRecord.id, nowDate);
    await authRepository.createPasswordReset({
      userId: userRecord.id,
      tokenHash,
      expiresAt,
      requestedIpHint: safeIpHint,
    });

    if (!mailTransport || typeof mailTransport.sendMail !== "function") {
      throw new AppError({
        statusCode: 503,
        code: "MAIL_UNAVAILABLE",
        message: "Password reset email service is not configured",
      });
    }

    const expiresInMinutes = Math.max(1, Math.round(passwordResetTtlMs / 60000));
    const resetBase = String(appOrigin || "http://localhost:3000").replace(/\/+$/, "");
    const resetUrl = `${resetBase}/admin/login/?resetToken=${encodeURIComponent(rawToken)}`;

    const mail = buildPasswordResetEmail({
      toEmail: userRecord.email,
      userName: userRecord.name || userRecord.email,
      resetUrl,
      resetToken: rawToken,
      expiresInMinutes,
      mailFrom,
    });

    try {
      await mailTransport.sendMail(mail);
    } catch {
      await authRepository.invalidatePasswordResetsForUser(userRecord.id, new Date(nowFn()));
      throw new AppError({
        statusCode: 503,
        code: "MAIL_DELIVERY_FAILED",
        message: "Unable to send password reset email right now. Please try again later.",
      });
    }

    return {
      accepted: true,
      expiresInMinutes,
    };
  }

  async function verifyPasswordResetToken({ token }) {
    assertDatabaseReady();
    const nowDate = new Date(nowFn());
    const tokenHash = hashSessionToken(token);
    const record = await authRepository.findActivePasswordResetByTokenHash(
      tokenHash,
      nowDate
    );
    if (!record) {
      throw new AppError({
        statusCode: 400,
        code: "INVALID_OR_EXPIRED_TOKEN",
        message: "This password reset link or token is invalid or has expired.",
      });
    }

    const user = await authRepository.findUserById(record.userId);
    if (!user || !user.active) {
      throw new AppError({
        statusCode: 400,
        code: "INVALID_OR_EXPIRED_TOKEN",
        message: "This password reset link or token is invalid or has expired.",
      });
    }

    return {
      valid: true,
      emailHint: maskEmailForHint(user.email),
      expiresAt: new Date(record.expiresAt).toISOString(),
    };
  }

  async function confirmPasswordReset({ token, password }) {
    assertDatabaseReady();
    const nowDate = new Date(nowFn());
    const tokenHash = hashSessionToken(token);
    const activeRecord = await authRepository.findActivePasswordResetByTokenHash(
      tokenHash,
      nowDate
    );
    if (!activeRecord) {
      throw new AppError({
        statusCode: 400,
        code: "INVALID_OR_EXPIRED_TOKEN",
        message: "This password reset link or token is invalid or has expired.",
      });
    }

    const user = await authRepository.findUserById(activeRecord.userId);
    if (!user || !user.active) {
      throw new AppError({
        statusCode: 400,
        code: "INVALID_OR_EXPIRED_TOKEN",
        message: "This password reset link or token is invalid or has expired.",
      });
    }

    const strengthErrors = validatePasswordStrength(password, { email: user.email });
    if (strengthErrors.length > 0) {
      throw new AppError({
        statusCode: 422,
        code: "VALIDATION_ERROR",
        message: strengthErrors[0] || "Password does not meet security requirements.",
        fields: strengthErrors.map((message) => ({ field: "password", message })),
      });
    }

    const consumed = await authRepository.consumePasswordResetByTokenHash(
      tokenHash,
      nowDate
    );
    if (!consumed) {
      throw new AppError({
        statusCode: 400,
        code: "INVALID_OR_EXPIRED_TOKEN",
        message: "This password reset link or token is invalid or has expired.",
      });
    }

    const nextHash = await hashPassword(password);
    await authRepository.updateUserPasswordHash(user.id, nextHash);
    const revokedSessions = await authRepository.deleteSessionsForUser(user.id);
    failedEmailAttempts.delete(user.email);

    return {
      reset: true,
      revokedSessions,
    };
  }

  return {
    login,
    authenticateSession,
    logout,
    listStaffUsers,
    getAccessSummary,
    revokeSessions,
    requestPasswordReset,
    verifyPasswordResetToken,
    confirmPasswordReset,
  };
}
