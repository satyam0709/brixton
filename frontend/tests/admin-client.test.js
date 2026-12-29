import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  fetchAdminUsersRequest,
  loginAdminRequest,
  logoutAdminRequest,
} from "../src/lib/api/admin-client.js";
import {
  DISALLOWED_CRAWLER_PREFIXES,
  isPublicIndexablePath,
} from "../src/lib/seo/constants.js";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Phase 15 admin client and SEO exclusion helpers", () => {
  it("excludes /admin and /api routes from public indexable paths", () => {
    assert.deepEqual(DISALLOWED_CRAWLER_PREFIXES, ["/admin", "/api"]);
    assert.equal(isPublicIndexablePath("/admin"), false);
    assert.equal(isPublicIndexablePath("/admin/"), false);
    assert.equal(isPublicIndexablePath("/admin/login/"), false);
    assert.equal(isPublicIndexablePath("/api/v1/admin/session/"), false);
    assert.equal(isPublicIndexablePath("/products/"), true);
    assert.equal(isPublicIndexablePath("/"), true);
    assert.equal(isPublicIndexablePath("/products"), false);
    assert.equal(isPublicIndexablePath("/admin/../products/"), false);
  });

  it("sends CSRF headers and handles 200, 401, 403, 429, and offline proxy responses", async () => {
    const calls = [];
    const fetchImpl = async (url, init) => {
      calls.push({ url, init });
      if (init.method === "POST") {
        return jsonResponse({
          data: {
            user: { id: "adm_1", email: "admin@brixton.test", role: "admin" },
            csrfToken: "csrf_sample",
            expiresAt: "2026-12-28T20:00:00.000Z",
          },
        });
      }
      if (init.method === "DELETE") {
        return jsonResponse({ data: { loggedOut: true } });
      }
      return jsonResponse({ data: [{ id: "adm_1", role: "admin" }] });
    };

    const login = await loginAdminRequest(
      { email: "admin@brixton.test", password: "SamplePassword!9" },
      { fetchImpl }
    );
    assert.equal(login.ok, true);
    assert.equal(calls[0].url, "/api/v1/admin/session/");
    assert.equal(calls[0].init.credentials, "same-origin");
    assert.equal(calls[0].init.headers["X-CSRF-Intent"], "admin-login");

    const logout = await logoutAdminRequest({ csrfToken: "csrf_sample" }, { fetchImpl });
    assert.equal(logout.ok, true);
    assert.equal(calls[1].init.method, "DELETE");
    assert.equal(calls[1].init.headers["X-CSRF-Token"], "csrf_sample");

    const users = await fetchAdminUsersRequest({ fetchImpl });
    assert.equal(users.ok, true);
    assert.equal(calls[2].url, "/api/v1/admin/users/");

    const invalid = await loginAdminRequest(
      { email: "admin@brixton.test", password: "wrong" },
      { fetchImpl: async () => jsonResponse({ error: { code: "INVALID_CREDENTIALS" } }, 401) }
    );
    assert.equal(invalid.ok, false);
    assert.equal(invalid.status, 401);

    const forbidden = await fetchAdminUsersRequest({
      fetchImpl: async () => jsonResponse({ error: { code: "FORBIDDEN" } }, 403),
    });
    assert.equal(forbidden.ok, false);
    assert.equal(forbidden.status, 403);

    const limited = await loginAdminRequest(
      { email: "admin@brixton.test", password: "wrong" },
      { fetchImpl: async () => jsonResponse({ error: { code: "RATE_LIMITED" } }, 429) }
    );
    assert.equal(limited.ok, false);
    assert.equal(limited.status, 429);

    const offline = await loginAdminRequest(
      { email: "admin@brixton.test", password: "wrong" },
      { fetchImpl: async () => new Response("Bad Gateway", { status: 502 }) }
    );
    assert.equal(offline.ok, false);
    assert.equal(offline.code, "SERVICE_UNAVAILABLE");
  });
});
