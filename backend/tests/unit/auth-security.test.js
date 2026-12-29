import assert from "node:assert/strict";
import crypto from "node:crypto";
import { describe, it } from "node:test";
import {
  ADMIN_SESSION_COOKIE_NAME,
  parseCookies,
  serializeClearedSessionCookie,
  serializeSessionCookie,
} from "../../src/modules/auth/cookies.js";
import {
  deriveCsrfToken,
  verifyAdminOrigin,
  verifyCsrfToken,
  verifyLoginIntentHeader,
} from "../../src/modules/auth/csrf.js";
import {
  hashPassword,
  validatePasswordStrength,
  verifyDummyPassword,
  verifyPassword,
} from "../../src/modules/auth/password.js";
import {
  ADMIN_ROLES,
  PERMISSIONS,
  getPermissionsForRole,
  isValidAdminRole,
  roleHasPermission,
} from "../../src/modules/auth/roles.js";

function makeFakeRequest(headers = {}) {
  const normalized = new Map();
  for (const [key, value] of Object.entries(headers)) {
    normalized.set(key.toLowerCase(), value);
  }
  return {
    get(name) {
      return normalized.get(String(name).toLowerCase());
    },
  };
}

describe("admin auth security primitives", () => {
  it("hashes and verifies passwords with scrypt and rejects malformed or oversized input", async () => {
    const sampleSecret = `${crypto.randomBytes(12).toString("base64url")}!9Aa`;
    const hashOne = await hashPassword(sampleSecret);
    const hashTwo = await hashPassword(sampleSecret);

    assert.ok(hashOne.startsWith("scrypt$16384$8$1$"));
    assert.notEqual(hashOne, hashTwo);
    assert.equal(hashOne.includes(sampleSecret), false);
    assert.equal(await verifyPassword(sampleSecret, hashOne), true);
    assert.equal(await verifyPassword(`${sampleSecret}x`, hashOne), false);
    assert.equal(await verifyPassword(sampleSecret, "scrypt$bad$hash"), false);
    assert.equal(await verifyPassword("a".repeat(260), hashOne), false);
    assert.equal(await verifyDummyPassword(sampleSecret), false);
  });

  it("enforces password strength policy without leaking weak terms", () => {
    const email = "ops@company.test";
    assert.ok(validatePasswordStrength("short1!", { email }).length > 0);
    assert.ok(validatePasswordStrength("onlylettershereplease", { email }).length > 0);
    assert.ok(validatePasswordStrength("aaaaaaaaaaaa", { email }).length > 0);
    assert.ok(validatePasswordStrength("myPassword!1234", { email }).length > 0);
    assert.ok(validatePasswordStrength("hello-ops-98765!", { email }).length > 0);
    assert.ok(validatePasswordStrength("brixton-99999-test", { email }).length > 0);
    assert.ok(validatePasswordStrength("ValidPass\n12345!", { email }).length > 0);

    const strong = `${crypto.randomBytes(12).toString("base64url")}!9Zx`;
    assert.deepEqual(validatePasswordStrength(strong, { email }), []);
  });

  it("serializes secure HttpOnly SameSite=Strict cookies and parses safely", () => {
    const setCookie = serializeSessionCookie("tok+en/==", {
      maxAgeSeconds: 3600,
      secure: true,
    });
    assert.ok(setCookie.startsWith(`${ADMIN_SESSION_COOKIE_NAME}=`));
    assert.ok(setCookie.includes("HttpOnly"));
    assert.ok(setCookie.includes("Secure"));
    assert.ok(setCookie.includes("SameSite=Strict"));
    assert.ok(setCookie.includes("Path=/"));
    assert.ok(setCookie.includes("Max-Age=3600"));

    const cleared = serializeClearedSessionCookie({ secure: true });
    assert.ok(cleared.includes("Max-Age=0"));
    assert.ok(cleared.includes("HttpOnly"));
    assert.ok(cleared.includes("Secure"));
    assert.ok(cleared.includes("SameSite=Strict"));

    const parsed = parseCookies(
      `__proto__=evil; constructor=bad; ${ADMIN_SESSION_COOKIE_NAME}=tok%2Ben%2F%3D%3D; broken=%E0%A4%A`
    );
    assert.equal(Object.getPrototypeOf(parsed), null);
    assert.equal(parsed.__proto__, undefined);
    assert.equal(parsed.constructor, undefined);
    assert.equal(parsed[ADMIN_SESSION_COOKIE_NAME], "tok+en/==");
    assert.equal(parsed.broken, "%E0%A4%A");
  });

  it("derives and verifies HMAC CSRF tokens, origin headers, and login intent header", () => {
    const secret = crypto.randomBytes(32).toString("hex");
    const token = deriveCsrfToken({
      sessionSecret: secret,
      sessionId: "ses_1234",
      csrfNonce: "nonce_abcd",
    });

    assert.equal(
      verifyCsrfToken({
        providedToken: token,
        sessionSecret: secret,
        sessionId: "ses_1234",
        csrfNonce: "nonce_abcd",
      }),
      true
    );
    assert.equal(
      verifyCsrfToken({
        providedToken: token,
        sessionSecret: secret,
        sessionId: "ses_other",
        csrfNonce: "nonce_abcd",
      }),
      false
    );
    assert.equal(
      verifyCsrfToken({
        providedToken: "wrong-token",
        sessionSecret: secret,
        sessionId: "ses_1234",
        csrfNonce: "nonce_abcd",
      }),
      false
    );

    assert.doesNotThrow(() =>
      verifyAdminOrigin(makeFakeRequest({ origin: "http://localhost:3000" }), {
        appOrigin: "http://localhost:3000",
      })
    );
    assert.doesNotThrow(() =>
      verifyAdminOrigin(
        makeFakeRequest({ referer: "http://localhost:3000/admin/login/" }),
        { appOrigin: "http://localhost:3000" }
      )
    );
    assert.throws(
      () =>
        verifyAdminOrigin(makeFakeRequest({}), {
          appOrigin: "http://localhost:3000",
        }),
      (error) => error.statusCode === 403 && error.code === "CSRF_ORIGIN_MISMATCH"
    );
    assert.throws(
      () =>
        verifyAdminOrigin(makeFakeRequest({ origin: "https://evil.example" }), {
          appOrigin: "http://localhost:3000",
        }),
      (error) => error.statusCode === 403 && error.code === "CSRF_ORIGIN_MISMATCH"
    );

    assert.doesNotThrow(() =>
      verifyLoginIntentHeader(makeFakeRequest({ "x-csrf-intent": "admin-login" }))
    );
    assert.throws(
      () => verifyLoginIntentHeader(makeFakeRequest({})),
      (error) => error.statusCode === 403 && error.code === "CSRF_HEADER_REQUIRED"
    );
  });

  it("enforces least-privilege role permission matrices", () => {
    assert.deepEqual(ADMIN_ROLES, ["admin", "editor", "enquiry_reviewer"]);
    assert.equal(isValidAdminRole("admin"), true);
    assert.equal(isValidAdminRole("superadmin"), false);

    assert.equal(roleHasPermission("admin", PERMISSIONS.USERS_MANAGE), true);
    assert.equal(roleHasPermission("editor", PERMISSIONS.CATALOGUE_WRITE), true);
    assert.equal(roleHasPermission("editor", PERMISSIONS.USERS_MANAGE), false);
    assert.equal(roleHasPermission("editor", PERMISSIONS.ENQUIRIES_READ), false);
    assert.equal(roleHasPermission("enquiry_reviewer", PERMISSIONS.ENQUIRIES_WRITE), true);
    assert.equal(roleHasPermission("enquiry_reviewer", PERMISSIONS.CATALOGUE_WRITE), false);
    assert.equal(roleHasPermission("enquiry_reviewer", PERMISSIONS.USERS_MANAGE), false);
    assert.deepEqual(getPermissionsForRole("unknown"), []);
  });
});
