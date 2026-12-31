import assert from "node:assert/strict";
import crypto from "node:crypto";
import { after, before, beforeEach, describe, it } from "node:test";
import mongoose from "mongoose";
import { createApp } from "../../src/app.js";
import { AdminPasswordResetModel } from "../../src/modules/auth/adminPasswordReset.model.js";
import { AdminSessionModel } from "../../src/modules/auth/adminSession.model.js";
import { AdminUserModel } from "../../src/modules/auth/adminUser.model.js";
import { createCaptureTransport } from "../../src/modules/mail/mailTransport.js";
import { runAdminProvision } from "../../src/modules/auth/auth.provision.js";
import {
  createAuthRepository,
  hashSessionToken,
} from "../../src/modules/auth/auth.repository.js";
import {
  ADMIN_SESSION_COOKIE_NAME,
  parseCookies,
} from "../../src/modules/auth/cookies.js";
import { startIsolatedTestDatabase } from "../helpers/testDb.js";

const APP_ORIGIN = "http://localhost:3000";

function makeStrongTestPassword() {
  return `${crypto.randomBytes(14).toString("base64url")}!9Qa`;
}

async function withServer(application, run) {
  const server = await new Promise((resolve) => {
    const instance = application.listen(0, "127.0.0.1", () => resolve(instance));
  });
  try {
    const address = server.address();
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

function extractCookieValue(setCookieHeader) {
  if (!setCookieHeader) {
    return null;
  }
  const firstSegment = setCookieHeader.split(";")[0];
  const parsed = parseCookies(firstSegment);
  return parsed[ADMIN_SESSION_COOKIE_NAME] || null;
}

describe("admin authentication, sessions, CSRF, throttling, RBAC, and provisioning", () => {
  let testDb;
  let authRepository;

  before(async () => {
    testDb = await startIsolatedTestDatabase("brixton_phase15_test");
    authRepository = createAuthRepository({
      UserModel: AdminUserModel,
      SessionModel: AdminSessionModel,
    });
    await authRepository.ensureAllIndexes();
  });

  beforeEach(async () => {
    await testDb.clearCollections(mongoose.connection);
  });

  after(async () => {
    if (testDb) {
      await testDb.stop();
    }
  });

  it("provisions accounts privately with no default password and blocks CLI password arguments", async () => {
    const adminPassword = makeStrongTestPassword();
    const editorPassword = makeStrongTestPassword();

    await assert.rejects(
      () =>
        runAdminProvision({
          argv: ["--email", "admin@brixton.test", "--name", "Primary Admin"],
          env: {},
          authRepository,
        }),
      /no default password/i
    );

    await assert.rejects(
      () =>
        runAdminProvision({
          argv: ["--email", "admin@brixton.test", "--password", adminPassword],
          env: {},
          authRepository,
        }),
      /must not be passed as command-line arguments/i
    );

    await assert.rejects(
      () =>
        runAdminProvision({
          argv: ["--email", "admin@brixton.test", "--password-stdin"],
          env: {},
          stdinPassword: "short",
          authRepository,
        }),
      /Password policy rejected/i
    );

    const envBag = { ADMIN_BOOTSTRAP_PASSWORD: adminPassword };
    const first = await runAdminProvision({
      argv: ["--email", "admin@brixton.test", "--name", "Primary Admin"],
      env: envBag,
      authRepository,
    });
    assert.equal(first.ok, true);
    assert.equal(first.admin.role, "admin");
    assert.equal("passwordHash" in first.admin, false);
    assert.equal(envBag.ADMIN_BOOTSTRAP_PASSWORD, undefined);

    const stored = await authRepository.findUserByEmailWithHash("admin@brixton.test");
    assert.ok(stored.passwordHash.startsWith("scrypt$16384$8$1$"));
    assert.equal(stored.passwordHash.includes(adminPassword), false);

    await assert.rejects(
      () =>
        runAdminProvision({
          argv: ["--email", "second@brixton.test", "--password-stdin"],
          env: {},
          stdinPassword: editorPassword,
          authRepository,
        }),
      /already exists/i
    );

    const editor = await runAdminProvision({
      argv: [
        "--email",
        "editor@brixton.test",
        "--name",
        "Content Editor",
        "--role",
        "editor",
        "--allow-additional",
        "--password-stdin",
      ],
      env: {},
      stdinPassword: editorPassword,
      authRepository,
    });
    assert.equal(editor.ok, true);
    assert.equal(editor.admin.role, "editor");
  });

  it("blocks unauthenticated routes, public registration, CSRF violations, and enforces RBAC", async () => {
    const adminPassword = makeStrongTestPassword();
    const editorPassword = makeStrongTestPassword();
    const reviewerPassword = makeStrongTestPassword();
    const sessionSecret = crypto.randomBytes(32).toString("hex");

    const adminUser = await runAdminProvision({
      argv: ["--email", "admin@brixton.test", "--name", "Admin", "--password-stdin"],
      env: {},
      stdinPassword: adminPassword,
      authRepository,
    });
    await runAdminProvision({
      argv: [
        "--email",
        "editor@brixton.test",
        "--name",
        "Editor",
        "--role",
        "editor",
        "--allow-additional",
        "--password-stdin",
      ],
      env: {},
      stdinPassword: editorPassword,
      authRepository,
    });
    await runAdminProvision({
      argv: [
        "--email",
        "reviewer@brixton.test",
        "--name",
        "Reviewer",
        "--role",
        "enquiry_reviewer",
        "--allow-additional",
        "--password-stdin",
      ],
      env: {},
      stdinPassword: reviewerPassword,
      authRepository,
    });

    const application = createApp({
      nodeEnv: "test",
      appOrigin: APP_ORIGIN,
      sessionSecret,
      adminCookieSecure: true,
      adminLoginRateLimitMax: 20,
      authRepository,
      databaseConnection: mongoose.connection,
    });

    await withServer(application, async (baseUrl) => {
      for (const pathCheck of [
        { method: "GET", url: "/api/v1/admin/session" },
        { method: "DELETE", url: "/api/v1/admin/session" },
        { method: "GET", url: "/api/v1/admin/access" },
        { method: "GET", url: "/api/v1/admin/users" },
        { method: "POST", url: "/api/v1/admin/sessions/revoke-all" },
        { method: "POST", url: "/api/v1/admin/register" },
      ]) {
        const headers = pathCheck.method === "POST" ? { "content-type": "application/json" } : {};
        const body = pathCheck.method === "POST" ? "{}" : undefined;
        const res = await fetch(`${baseUrl}${pathCheck.url}`, {
          method: pathCheck.method,
          headers,
          body,
        });
        assert.equal(res.status, 401, `expected 401 on ${pathCheck.method} ${pathCheck.url}`);
        assert.ok(res.headers.get("cache-control")?.includes("no-store"));
        assert.ok(res.headers.get("x-robots-tag")?.includes("noindex"));
      }

      for (const regPath of ["/api/v1/auth/register", "/api/v1/register"]) {
        const res = await fetch(`${baseUrl}${regPath}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: "intruder@example.test", password: adminPassword }),
        });
        assert.equal(res.status, 404);
      }

      const evilOriginLogin = await fetch(`${baseUrl}/api/v1/admin/session`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://evil.example",
          "x-csrf-intent": "admin-login",
        },
        body: JSON.stringify({ email: "admin@brixton.test", password: adminPassword }),
      });
      assert.equal(evilOriginLogin.status, 403);
      assert.equal((await evilOriginLogin.json()).error.code, "CSRF_ORIGIN_MISMATCH");

      const missingIntentLogin = await fetch(`${baseUrl}/api/v1/admin/session`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
        },
        body: JSON.stringify({ email: "admin@brixton.test", password: adminPassword }),
      });
      assert.equal(missingIntentLogin.status, 403);
      assert.equal((await missingIntentLogin.json()).error.code, "CSRF_HEADER_REQUIRED");

      const wrongContentType = await fetch(`${baseUrl}/api/v1/admin/session`, {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-login",
        },
        body: "email=admin@brixton.test",
      });
      assert.equal(wrongContentType.status, 415);

      const loginRes = await fetch(`${baseUrl}/api/v1/admin/session`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-login",
        },
        body: JSON.stringify({ email: "admin@brixton.test", password: adminPassword }),
      });
      assert.equal(loginRes.status, 200);
      const setCookie = loginRes.headers.get("set-cookie");
      assert.ok(setCookie?.includes("HttpOnly"));
      assert.ok(setCookie?.includes("Secure"));
      assert.ok(setCookie?.includes("SameSite=Strict"));
      assert.ok(setCookie?.includes("Path=/"));
      assert.ok(setCookie?.includes("Max-Age="));

      const rawToken = extractCookieValue(setCookie);
      assert.ok(rawToken && rawToken.length >= 32);
      const loginJson = await loginRes.json();
      assert.equal(loginJson.data.user.email, "admin@brixton.test");
      assert.equal("passwordHash" in loginJson.data.user, false);
      assert.ok(loginJson.data.csrfToken);

      const sessionInDb = await AdminSessionModel.findOne({
        tokenHash: hashSessionToken(rawToken),
      }).lean();
      assert.ok(sessionInDb);
      assert.notEqual(sessionInDb.tokenHash, rawToken);

      const adminCookie = `${ADMIN_SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`;

      const missingCsrfLogout = await fetch(`${baseUrl}/api/v1/admin/session`, {
        method: "DELETE",
        headers: {
          origin: APP_ORIGIN,
          cookie: adminCookie,
        },
      });
      assert.equal(missingCsrfLogout.status, 403);
      assert.equal((await missingCsrfLogout.json()).error.code, "CSRF_TOKEN_INVALID");

      const wrongOriginLogout = await fetch(`${baseUrl}/api/v1/admin/session`, {
        method: "DELETE",
        headers: {
          origin: "https://attacker.example",
          cookie: adminCookie,
          "x-csrf-token": loginJson.data.csrfToken,
        },
      });
      assert.equal(wrongOriginLogout.status, 403);
      assert.equal((await wrongOriginLogout.json()).error.code, "CSRF_ORIGIN_MISMATCH");

      const adminUsersRes = await fetch(`${baseUrl}/api/v1/admin/users`, {
        headers: { cookie: adminCookie },
      });
      assert.equal(adminUsersRes.status, 200);
      const adminUsersJson = await adminUsersRes.json();
      assert.equal(adminUsersJson.meta.total, 3);
      assert.ok(adminUsersJson.data.every((item) => !("passwordHash" in item)));

      const editorLoginRes = await fetch(`${baseUrl}/api/v1/admin/session`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-login",
        },
        body: JSON.stringify({ email: "editor@brixton.test", password: editorPassword }),
      });
      const editorToken = extractCookieValue(editorLoginRes.headers.get("set-cookie"));
      const editorJson = await editorLoginRes.json();
      const editorCookie = `${ADMIN_SESSION_COOKIE_NAME}=${encodeURIComponent(editorToken)}`;

      const editorCrossCsrf = await fetch(`${baseUrl}/api/v1/admin/session`, {
        method: "DELETE",
        headers: {
          origin: APP_ORIGIN,
          cookie: editorCookie,
          "x-csrf-token": loginJson.data.csrfToken,
        },
      });
      assert.equal(editorCrossCsrf.status, 403);
      assert.equal((await editorCrossCsrf.json()).error.code, "CSRF_TOKEN_INVALID");

      const editorUsersRes = await fetch(`${baseUrl}/api/v1/admin/users`, {
        headers: { cookie: editorCookie },
      });
      assert.equal(editorUsersRes.status, 403);
      assert.equal((await editorUsersRes.json()).error.code, "FORBIDDEN");

      const editorCrossRevoke = await fetch(`${baseUrl}/api/v1/admin/sessions/revoke-all`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          cookie: editorCookie,
          "x-csrf-token": editorJson.data.csrfToken,
        },
        body: JSON.stringify({ userId: adminUser.admin.id }),
      });
      assert.equal(editorCrossRevoke.status, 403);

      const reviewerLoginRes = await fetch(`${baseUrl}/api/v1/admin/session`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-login",
        },
        body: JSON.stringify({ email: "reviewer@brixton.test", password: reviewerPassword }),
      });
      const reviewerToken = extractCookieValue(reviewerLoginRes.headers.get("set-cookie"));
      const reviewerCookie = `${ADMIN_SESSION_COOKIE_NAME}=${encodeURIComponent(reviewerToken)}`;
      const reviewerUsersRes = await fetch(`${baseUrl}/api/v1/admin/users`, {
        headers: { cookie: reviewerCookie },
      });
      assert.equal(reviewerUsersRes.status, 403);

      const logoutRes = await fetch(`${baseUrl}/api/v1/admin/session`, {
        method: "DELETE",
        headers: {
          origin: APP_ORIGIN,
          cookie: adminCookie,
          "x-csrf-token": loginJson.data.csrfToken,
        },
      });
      assert.equal(logoutRes.status, 200);
      assert.ok(logoutRes.headers.get("set-cookie")?.includes("Max-Age=0"));

      const replayAfterLogout = await fetch(`${baseUrl}/api/v1/admin/session`, {
        headers: { cookie: adminCookie },
      });
      assert.equal(replayAfterLogout.status, 401);
    });
  });

  it("enforces idle expiry, absolute expiry, account deactivation, login throttling, and zero secret logging", async () => {
    const adminPassword = makeStrongTestPassword();
    const sessionSecret = crypto.randomBytes(32).toString("hex");
    let fakeNowMs = 1_760_000_000_000;
    const capturedLogs = [];
    const origLog = console.log;
    const origWarn = console.warn;
    const origError = console.error;
    console.log = (...args) => capturedLogs.push(args.join(" "));
    console.warn = (...args) => capturedLogs.push(args.join(" "));
    console.error = (...args) => capturedLogs.push(args.join(" "));

    try {
      await runAdminProvision({
        argv: ["--email", "expiry@brixton.test", "--name", "Expiry Admin", "--password-stdin"],
        env: {},
        stdinPassword: adminPassword,
        authRepository,
      });

      const application = createApp({
        nodeEnv: "test",
        appOrigin: APP_ORIGIN,
        sessionSecret,
        adminCookieSecure: true,
        adminSessionTtlMs: 120000,
        adminSessionIdleTtlMs: 30000,
        adminLoginRateLimitWindowMs: 60000,
        adminLoginRateLimitMax: 3,
        authRepository,
        databaseConnection: mongoose.connection,
        authNowFn: () => fakeNowMs,
      });

      await withServer(application, async (baseUrl) => {
        const loginIdle = await fetch(`${baseUrl}/api/v1/admin/session`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            origin: APP_ORIGIN,
            "x-csrf-intent": "admin-login",
          },
          body: JSON.stringify({ email: "expiry@brixton.test", password: adminPassword }),
        });
        assert.equal(loginIdle.status, 200);
        const idleToken = extractCookieValue(loginIdle.headers.get("set-cookie"));
        const idleCookie = `${ADMIN_SESSION_COOKIE_NAME}=${encodeURIComponent(idleToken)}`;

        fakeNowMs += 31000;
        const afterIdle = await fetch(`${baseUrl}/api/v1/admin/session`, {
          headers: { cookie: idleCookie },
        });
        assert.equal(afterIdle.status, 401);
        assert.ok(afterIdle.headers.get("set-cookie")?.includes("Max-Age=0"));
        assert.equal(await AdminSessionModel.countDocuments(), 0);

        const loginAbs = await fetch(`${baseUrl}/api/v1/admin/session`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            origin: APP_ORIGIN,
            "x-csrf-intent": "admin-login",
          },
          body: JSON.stringify({ email: "expiry@brixton.test", password: adminPassword }),
        });
        assert.equal(loginAbs.status, 200);
        const absToken = extractCookieValue(loginAbs.headers.get("set-cookie"));
        const absCookie = `${ADMIN_SESSION_COOKIE_NAME}=${encodeURIComponent(absToken)}`;

        for (let step = 0; step < 5; step += 1) {
          fakeNowMs += 20000;
          const keepAlive = await fetch(`${baseUrl}/api/v1/admin/session`, {
            headers: { cookie: absCookie },
          });
          assert.equal(keepAlive.status, 200);
        }

        fakeNowMs += 25000;
        const afterAbsolute = await fetch(`${baseUrl}/api/v1/admin/session`, {
          headers: { cookie: absCookie },
        });
        assert.equal(afterAbsolute.status, 401);
        assert.equal(await AdminSessionModel.countDocuments(), 0);

        const loginBeforeDeactivate = await fetch(`${baseUrl}/api/v1/admin/session`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            origin: APP_ORIGIN,
            "x-csrf-intent": "admin-login",
          },
          body: JSON.stringify({ email: "expiry@brixton.test", password: adminPassword }),
        });
        const activeToken = extractCookieValue(loginBeforeDeactivate.headers.get("set-cookie"));
        const activeCookie = `${ADMIN_SESSION_COOKIE_NAME}=${encodeURIComponent(activeToken)}`;

        const deactivated = await runAdminProvision({
          argv: ["--deactivate", "expiry@brixton.test"],
          authRepository,
        });
        assert.equal(deactivated.ok, true);
        assert.equal(deactivated.revokedSessions, 1);

        const afterDeactivate = await fetch(`${baseUrl}/api/v1/admin/session`, {
          headers: { cookie: activeCookie },
        });
        assert.equal(afterDeactivate.status, 401);

        const throttleApp = createApp({
          nodeEnv: "test",
          appOrigin: APP_ORIGIN,
          sessionSecret,
          adminCookieSecure: true,
          adminLoginRateLimitWindowMs: 60000,
          adminLoginRateLimitMax: 2,
          authRepository,
          databaseConnection: mongoose.connection,
          authNowFn: () => fakeNowMs,
        });

        await withServer(throttleApp, async (throttleBaseUrl) => {
          for (let attempt = 0; attempt < 2; attempt += 1) {
            const bad = await fetch(`${throttleBaseUrl}/api/v1/admin/session`, {
              method: "POST",
              headers: {
                "content-type": "application/json",
                origin: APP_ORIGIN,
                "x-csrf-intent": "admin-login",
              },
              body: JSON.stringify({ email: "nobody@brixton.test", password: "wrong-password-123" }),
            });
            assert.equal(bad.status, 401);
          }

          const throttled = await fetch(`${throttleBaseUrl}/api/v1/admin/session`, {
            method: "POST",
            headers: {
              "content-type": "application/json",
              origin: APP_ORIGIN,
              "x-csrf-intent": "admin-login",
            },
            body: JSON.stringify({ email: "nobody@brixton.test", password: "wrong-password-123" }),
          });
          assert.equal(throttled.status, 429);
          assert.ok(Number(throttled.headers.get("retry-after")) >= 1);
        });

        const joinedLogs = capturedLogs.join("\n");
        assert.equal(joinedLogs.includes(adminPassword), false);
        assert.equal(joinedLogs.includes(sessionSecret), false);
        assert.equal(joinedLogs.includes(idleToken), false);
        assert.equal(joinedLogs.includes(absToken), false);
        assert.equal(joinedLogs.includes(activeToken), false);
      });
    } finally {
      console.log = origLog;
      console.warn = origWarn;
      console.error = origError;
    }
  });

  it("handles forgot password end-to-end with hashed tokens, anti-enumeration, single-use, expiry, and session revocation", async () => {
    await AdminPasswordResetModel.deleteMany({});
    const oldPassword = makeStrongTestPassword();
    const newPassword = makeStrongTestPassword();
    const sessionSecret = crypto.randomBytes(32).toString("hex");
    let fakeNowMs = 1_760_100_000_000;
    const captureTransport = createCaptureTransport();

    await runAdminProvision({
      argv: ["--email", "reset@brixton.test", "--name", "Reset Admin", "--password-stdin"],
      env: {},
      stdinPassword: oldPassword,
      authRepository: createAuthRepository(),
    });

    const application = createApp({
      nodeEnv: "test",
      appOrigin: APP_ORIGIN,
      sessionSecret,
      adminCookieSecure: false,
      mailTransport: captureTransport,
      authNowFn: () => fakeNowMs,
      databaseConnection: mongoose.connection,
    });

    await withServer(application, async (baseUrl) => {
      const loginRes = await fetch(`${baseUrl}/api/v1/admin/session`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-login",
        },
        body: JSON.stringify({ email: "reset@brixton.test", password: oldPassword }),
      });
      assert.equal(loginRes.status, 200);
      const oldSessionToken = extractCookieValue(loginRes.headers.get("set-cookie"));
      const oldSessionCookie = `${ADMIN_SESSION_COOKIE_NAME}=${encodeURIComponent(oldSessionToken)}`;

      const missingHeader = await fetch(`${baseUrl}/api/v1/admin/password-reset/request`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: APP_ORIGIN },
        body: JSON.stringify({ email: "reset@brixton.test" }),
      });
      assert.equal(missingHeader.status, 403);

      const unknownRes = await fetch(`${baseUrl}/api/v1/admin/password-reset/request`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-password-reset",
        },
        body: JSON.stringify({ email: "nobody@brixton.test" }),
      });
      assert.equal(unknownRes.status, 200);
      assert.equal(captureTransport.getCapturedMessages().length, 0);

      const reqRes = await fetch(`${baseUrl}/api/v1/admin/password-reset/request`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-password-reset",
        },
        body: JSON.stringify({ email: "reset@brixton.test" }),
      });
      assert.equal(reqRes.status, 200);
      const sentMessages = captureTransport.getCapturedMessages();
      assert.equal(sentMessages.length, 1);
      assert.equal(sentMessages[0].to, "reset@brixton.test");

      const tokenMatch = sentMessages[0].text.match(/resetToken=([A-Za-z0-9_-]+)/);
      assert.ok(tokenMatch && tokenMatch[1], "Reset email must contain resetToken URL parameter");
      const rawResetToken = tokenMatch[1];

      const storedReset = await AdminPasswordResetModel.findOne({
        tokenHash: hashSessionToken(rawResetToken),
      }).lean();
      assert.ok(storedReset);
      assert.notEqual(storedReset.tokenHash, rawResetToken);
      assert.equal(storedReset.usedAt, null);

      const verifyRes = await fetch(`${baseUrl}/api/v1/admin/password-reset/verify`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-password-reset",
        },
        body: JSON.stringify({ token: rawResetToken }),
      });
      assert.equal(verifyRes.status, 200);
      const verifyJson = await verifyRes.json();
      assert.equal(verifyJson.data.valid, true);
      assert.equal(verifyJson.data.emailHint, "re***@brixton.test");

      const weakRes = await fetch(`${baseUrl}/api/v1/admin/password-reset/confirm`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-password-reset",
        },
        body: JSON.stringify({ token: rawResetToken, password: "weak" }),
      });
      assert.equal(weakRes.status, 422);

      const confirmRes = await fetch(`${baseUrl}/api/v1/admin/password-reset/confirm`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-password-reset",
        },
        body: JSON.stringify({ token: rawResetToken, password: newPassword }),
      });
      assert.equal(confirmRes.status, 200);
      const confirmJson = await confirmRes.json();
      assert.equal(confirmJson.data.reset, true);
      assert.equal(confirmJson.data.revokedSessions, 1);

      const replayRes = await fetch(`${baseUrl}/api/v1/admin/password-reset/confirm`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-password-reset",
        },
        body: JSON.stringify({ token: rawResetToken, password: makeStrongTestPassword() }),
      });
      assert.equal(replayRes.status, 400);
      assert.equal((await replayRes.json()).error.code, "INVALID_OR_EXPIRED_TOKEN");

      const oldSessionCheck = await fetch(`${baseUrl}/api/v1/admin/session`, {
        headers: { cookie: oldSessionCookie },
      });
      assert.equal(oldSessionCheck.status, 401);

      const oldPassLogin = await fetch(`${baseUrl}/api/v1/admin/session`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-login",
        },
        body: JSON.stringify({ email: "reset@brixton.test", password: oldPassword }),
      });
      assert.equal(oldPassLogin.status, 401);

      const newPassLogin = await fetch(`${baseUrl}/api/v1/admin/session`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-login",
        },
        body: JSON.stringify({ email: "reset@brixton.test", password: newPassword }),
      });
      assert.equal(newPassLogin.status, 200);

      const reqRes2 = await fetch(`${baseUrl}/api/v1/admin/password-reset/request`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-password-reset",
        },
        body: JSON.stringify({ email: "reset@brixton.test" }),
      });
      assert.equal(reqRes2.status, 200);
      const expiredToken = captureTransport
        .getCapturedMessages()[1]
        .text.match(/resetToken=([A-Za-z0-9_-]+)/)[1];

      fakeNowMs += 16 * 60 * 1000;
      const expiredVerify = await fetch(`${baseUrl}/api/v1/admin/password-reset/verify`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: APP_ORIGIN,
          "x-csrf-intent": "admin-password-reset",
        },
        body: JSON.stringify({ token: expiredToken }),
      });
      assert.equal(expiredVerify.status, 400);
      assert.equal((await expiredVerify.json()).error.code, "INVALID_OR_EXPIRED_TOKEN");
    });
  });
});
