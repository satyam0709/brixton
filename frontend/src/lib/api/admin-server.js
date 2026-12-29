import { cookies } from "next/headers";
import { ContentApiError, resolveApiConfig } from "@/lib/content/api-adapter";

const ADMIN_SESSION_COOKIE_NAME = "brixton_admin_session";

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error("Admin server API helper cannot run in the browser.");
  }
}

export async function fetchAdminEndpoint(
  endpointPath,
  { cookieValue, allowUnauthorized = false, allowNotFound = false, allowForbidden = false } = {}
) {
  assertServerOnly();
  const { baseUrl, timeoutMs } = resolveApiConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  let response;
  try {
    response = await fetch(`${baseUrl}${endpointPath}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Cookie: `${ADMIN_SESSION_COOKIE_NAME}=${encodeURIComponent(cookieValue)}`,
      },
      cache: "no-store",
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new ContentApiError({
        code: "API_TIMEOUT",
        message: "Authentication service timed out.",
        statusCode: 504,
        cause: error,
      });
    }
    throw new ContentApiError({
      code: "API_UNAVAILABLE",
      message: "Authentication service is currently unavailable.",
      statusCode: 503,
      cause: error,
    });
  } finally {
    clearTimeout(timer);
  }

  if (allowUnauthorized && response.status === 401) {
    return { status: 401, payload: null };
  }
  if (allowNotFound && response.status === 404) {
    return { status: 404, payload: null };
  }
  if (allowForbidden && response.status === 403) {
    return { status: 403, payload: null };
  }

  const rawText = await response.text();
  let payload = null;
  if (rawText) {
    try {
      payload = JSON.parse(rawText);
    } catch (error) {
      throw new ContentApiError({
        code: "API_INVALID_RESPONSE",
        message: "Authentication service returned an invalid response.",
        statusCode: response.ok ? 502 : response.status >= 500 ? 503 : response.status,
        cause: error,
      });
    }
  }

  if (!response.ok) {
    const errorBody = payload?.error || {};
    throw new ContentApiError({
      code:
        typeof errorBody.code === "string" && errorBody.code
          ? errorBody.code
          : "API_UNAVAILABLE",
      message:
        typeof errorBody.message === "string" && errorBody.message
          ? errorBody.message
          : "Unable to communicate with authentication service.",
      statusCode: response.status >= 500 ? 503 : response.status,
      requestId: errorBody.requestId || null,
    });
  }

  if (!payload || typeof payload !== "object" || !("data" in payload)) {
    throw new ContentApiError({
      code: "API_INVALID_RESPONSE",
      message: "Authentication service returned an unexpected payload shape.",
      statusCode: 502,
    });
  }

  return { status: response.status, payload };
}

export async function getServerAdminSession() {
  assertServerOnly();
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value || "";

  if (!cookieValue) {
    return {
      authenticated: false,
      hadCookie: false,
      session: null,
      cookieValue: null,
    };
  }

  const result = await fetchAdminEndpoint("/admin/session", {
    cookieValue,
    allowUnauthorized: true,
  });

  if (result.status === 401) {
    return {
      authenticated: false,
      hadCookie: true,
      session: null,
      cookieValue: null,
    };
  }

  return {
    authenticated: true,
    hadCookie: true,
    session: result.payload.data,
    cookieValue,
  };
}

export async function getServerAdminWorkspaceData({ cookieValue, role }) {
  assertServerOnly();
  const accessRes = await fetchAdminEndpoint("/admin/access", { cookieValue });
  let staffUsers = null;

  if (role === "admin") {
    const usersRes = await fetchAdminEndpoint("/admin/users", { cookieValue });
    staffUsers = Array.isArray(usersRes.payload.data) ? usersRes.payload.data : [];
  }

  return {
    modules: Array.isArray(accessRes.payload.data?.modules)
      ? accessRes.payload.data.modules
      : [],
    staffUsers,
  };
}
