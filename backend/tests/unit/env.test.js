import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import {
  ConfigValidationError,
  backendRootDir,
  extractDatabaseName,
  getEnv,
  redactMongoUri,
} from "../../src/config/env.js";

function expectConfigError(source, expectedField, options = {}) {
  let caught = null;
  try {
    getEnv(source, options);
  } catch (error) {
    caught = error;
  }
  assert.ok(caught instanceof ConfigValidationError, "expected ConfigValidationError");
  assert.equal(caught.code, "INVALID_CONFIG");
  assert.ok(
    caught.fields.some((entry) => entry.field === expectedField),
    `expected error for field "${expectedField}", got: ${JSON.stringify(caught.fields)}`
  );
  return caught;
}

describe("environment configuration validation", () => {
  it("parses valid development and test defaults", () => {
    const devEnv = getEnv({ NODE_ENV: "development" });
    assert.equal(devEnv.nodeEnv, "development");
    assert.equal(devEnv.port, 5000);
    assert.equal(devEnv.databaseName, "brixton_dev");
    assert.equal(devEnv.allowPreviewContent, false);
    assert.equal(
      devEnv.catalogueFile,
      path.join(backendRootDir, "data", "approved", "catalogue.json")
    );

    const testEnv = getEnv({ NODE_ENV: "test" });
    assert.equal(testEnv.databaseName, "brixton_test");
  });

  it("rejects invalid NODE_ENV, PORT, APP_ORIGIN, and JSON_BODY_LIMIT", () => {
    expectConfigError({ NODE_ENV: "staging" }, "NODE_ENV");
    expectConfigError({ PORT: "70000" }, "PORT");
    expectConfigError({ PORT: "abc" }, "PORT");
    expectConfigError({ APP_ORIGIN: "ftp://example.com" }, "APP_ORIGIN");
    expectConfigError({ APP_ORIGIN: "https://example.com/subpath" }, "APP_ORIGIN");
    expectConfigError({ JSON_BODY_LIMIT: "5mb" }, "JSON_BODY_LIMIT");
    expectConfigError({ JSON_BODY_LIMIT: "huge" }, "JSON_BODY_LIMIT");
  });

  it("rejects missing, empty, malformed, and DB-less MONGODB_URI values", () => {
    expectConfigError({}, "MONGODB_URI", { requireExplicitMongoUri: true });
    expectConfigError({ MONGODB_URI: "   " }, "MONGODB_URI");
    expectConfigError({ MONGODB_URI: "mysql://127.0.0.1:3306/brixton" }, "MONGODB_URI");
    expectConfigError({ MONGODB_URI: "mongodb://127.0.0.1:27017/" }, "MONGODB_URI");
    expectConfigError({ MONGODB_URI: "mongodb://127.0.0.1:27017" }, "MONGODB_URI");
  });

  it("enforces test and production database isolation", () => {
    expectConfigError(
      { NODE_ENV: "test", MONGODB_URI: "mongodb://127.0.0.1:27017/brixton_dev" },
      "MONGODB_URI"
    );
    expectConfigError(
      { NODE_ENV: "test", MONGODB_URI: "mongodb://127.0.0.1:27017/brixton_prod" },
      "MONGODB_URI"
    );
    expectConfigError(
      {
        NODE_ENV: "production",
        APP_ORIGIN: "https://brixtonpower.in",
        MONGODB_URI: "mongodb://127.0.0.1:27017/brixton_dev",
        MAIL_MODE: "smtp",
        MAIL_FROM: "noreply@brixtonpower.in",
        ENQUIRY_TO: "sales@brixtonpower.in",
      },
      "MONGODB_URI"
    );
    expectConfigError(
      {
        NODE_ENV: "production",
        APP_ORIGIN: "https://brixtonpower.in",
        MONGODB_URI: "mongodb://127.0.0.1:27017/brixton_test",
        MAIL_MODE: "smtp",
        MAIL_FROM: "noreply@brixtonpower.in",
        ENQUIRY_TO: "sales@brixtonpower.in",
      },
      "MONGODB_URI"
    );
  });

  it("blocks preview content and capture/test mail settings in production", () => {
    const error = expectConfigError(
      {
        NODE_ENV: "production",
        APP_ORIGIN: "https://brixtonpower.in",
        MONGODB_URI: "mongodb://127.0.0.1:27017/brixton_prod",
        ALLOW_PREVIEW_CONTENT: "true",
        CATALOGUE_FILE: "data/preview/catalogue.json",
        MAIL_MODE: "capture",
        MAIL_FROM: "preview@example.test",
        ENQUIRY_TO: "inbox@example.com",
      },
      "ALLOW_PREVIEW_CONTENT"
    );

    const fields = new Set(error.fields.map((item) => item.field));
    assert.ok(fields.has("CATALOGUE_FILE"));
    assert.ok(fields.has("MAIL_MODE"));
    assert.ok(fields.has("MAIL_FROM"));
    assert.ok(fields.has("ENQUIRY_TO"));
    assert.ok(fields.has("SESSION_SECRET"));
  });

  it("enforces SESSION_SECRET and secure admin cookie requirements", () => {
    const devOne = getEnv({ NODE_ENV: "development" });
    const devTwo = getEnv({ NODE_ENV: "development" });
    assert.ok(devOne.sessionSecret.length >= 64);
    assert.equal(devOne.sessionSecret, devTwo.sessionSecret);
    assert.equal(devOne.adminCookieSecure, true);
    assert.equal(devOne.adminSessionTtlMs, 28800000);
    assert.equal(devOne.adminSessionIdleTtlMs, 3600000);
    assert.equal(devOne.adminLoginRateLimitMax, 5);

    expectConfigError({ NODE_ENV: "development", SESSION_SECRET: "too-short" }, "SESSION_SECRET");
    expectConfigError(
      {
        NODE_ENV: "production",
        APP_ORIGIN: "https://brixtonpower.in",
        MONGODB_URI: "mongodb://127.0.0.1:27017/brixton_prod",
        MAIL_MODE: "smtp",
        MAIL_FROM: "noreply@brixtonpower.in",
        ENQUIRY_TO: "sales@brixtonpower.in",
        SESSION_SECRET: "test-placeholder-secret-that-is-long-enough-1234",
        ADMIN_COOKIE_SECURE: "false",
      },
      "SESSION_SECRET"
    );
    expectConfigError(
      {
        NODE_ENV: "production",
        APP_ORIGIN: "https://brixtonpower.in",
        MONGODB_URI: "mongodb://127.0.0.1:27017/brixton_prod",
        MAIL_MODE: "smtp",
        MAIL_FROM: "noreply@brixtonpower.in",
        ENQUIRY_TO: "sales@brixtonpower.in",
        SESSION_SECRET: "9f8e7d6c5b4a39281726354453627180a1b2c3d4e5f60718",
        ADMIN_COOKIE_SECURE: "false",
      },
      "ADMIN_COOKIE_SECURE"
    );
  });

  it("extracts database names and redacts credentials from Mongo URIs", () => {
    assert.equal(
      extractDatabaseName("mongodb://user:secret@127.0.0.1:27017/brixton_prod?retryWrites=true"),
      "brixton_prod"
    );
    assert.equal(
      extractDatabaseName("mongodb+srv://user:secret@cluster.example.net/brixton_live"),
      "brixton_live"
    );
    const redacted = redactMongoUri("mongodb://admin:s3cr3tPass@127.0.0.1:27017/brixton_prod");
    assert.equal(redacted, "mongodb://<redacted>@127.0.0.1:27017/brixton_prod");
    assert.equal(redacted.includes("s3cr3tPass"), false);
  });
});
