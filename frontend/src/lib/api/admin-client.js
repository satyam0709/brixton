const ADMIN_SESSION_ENDPOINT = "/api/v1/admin/session/";
const ADMIN_USERS_ENDPOINT = "/api/v1/admin/users/";
const DEFAULT_ADMIN_TIMEOUT_MS = 10000;

function formatFieldErrorMessage(message) {
  if (typeof message !== "string" || !message.trim()) {
    return "Please check this field.";
  }
  const trimmed = message.trim();
  if (trimmed === "is required") {
    return "This field is required.";
  }
  if (trimmed.startsWith("must ")) {
    return `This field ${trimmed}.`;
  }
  return trimmed;
}

function mapFieldErrors(fields) {
  if (!Array.isArray(fields)) {
    return {};
  }
  const mapped = {};
  for (const item of fields) {
    if (item && typeof item.field === "string" && item.field && !mapped[item.field]) {
      mapped[item.field] = formatFieldErrorMessage(item.message);
    }
  }
  return mapped;
}

async function sendAdminRequest(endpoint, init, options = {}) {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_ADMIN_TIMEOUT_MS;

  if (typeof fetchImpl !== "function") {
    return {
      ok: false,
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message: "Authentication service is temporarily unavailable.",
      fieldErrors: {},
      data: null,
      meta: null,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  let response;
  try {
    response = await fetchImpl(endpoint, {
      ...init,
      credentials: "same-origin",
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      return {
        ok: false,
        status: 504,
        code: "REQUEST_TIMEOUT",
        message: "The request timed out. Please try again.",
        fieldErrors: {},
        data: null,
        meta: null,
      };
    }
    return {
      ok: false,
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message: "Authentication service is temporarily unavailable.",
      fieldErrors: {},
      data: null,
      meta: null,
    };
  } finally {
    clearTimeout(timer);
  }

  const rawText = await response.text();
  let parsed = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return {
        ok: false,
        status: response.status || 503,
        code: "SERVICE_UNAVAILABLE",
        message: "Authentication service is temporarily unavailable.",
        fieldErrors: {},
        data: null,
        meta: null,
      };
    }
  }

  if (response.ok) {
    if (!parsed || typeof parsed !== "object" || !("data" in parsed)) {
      return {
        ok: false,
        status: 502,
        code: "INVALID_RESPONSE",
        message: "Received an unexpected response from the authentication service.",
        fieldErrors: {},
        data: null,
        meta: null,
      };
    }
    return {
      ok: true,
      status: response.status,
      code: null,
      message: null,
      fieldErrors: {},
      data: parsed.data,
      meta: parsed.meta || null,
    };
  }

  const errorBody = parsed?.error || {};
  const code = typeof errorBody.code === "string" && errorBody.code ? errorBody.code : "REQUEST_FAILED";
  const fieldErrors = mapFieldErrors(errorBody.fields);

  if (response.status === 401) {
    return {
      ok: false,
      status: 401,
      code,
      message: "Invalid email or password.",
      fieldErrors: {},
      data: null,
      meta: null,
    };
  }
  if (response.status === 422) {
    return {
      ok: false,
      status: 422,
      code,
      message:
        typeof errorBody.message === "string" && errorBody.message
          ? errorBody.message
          : "Please review the highlighted fields and try again.",
      fieldErrors,
      data: null,
      meta: null,
    };
  }
  if (response.status === 429) {
    return {
      ok: false,
      status: 429,
      code: "RATE_LIMITED",
      message:
        typeof errorBody.message === "string" && errorBody.message
          ? errorBody.message
          : "Too many attempts. Please wait before trying again.",
      fieldErrors: {},
      data: null,
      meta: null,
    };
  }
  if (response.status === 403) {
    return {
      ok: false,
      status: 403,
      code,
      message:
        typeof errorBody.message === "string" && errorBody.message
          ? errorBody.message
          : "This request was rejected for security reasons. Please reload and try again.",
      fieldErrors: {},
      data: null,
      meta: null,
    };
  }
  if (response.status >= 500) {
    return {
      ok: false,
      status: response.status,
      code: code === "REQUEST_FAILED" ? "SERVICE_UNAVAILABLE" : code,
      message: "Authentication service is temporarily unavailable.",
      fieldErrors: {},
      data: null,
      meta: null,
    };
  }

  return {
    ok: false,
    status: response.status,
    code,
    message:
      typeof errorBody.message === "string" && errorBody.message
        ? errorBody.message
        : "Unable to complete the request.",
    fieldErrors,
    data: null,
    meta: null,
  };
}

export async function loginAdminRequest({ email, password }, options = {}) {
  return sendAdminRequest(
    options.endpoint ?? ADMIN_SESSION_ENDPOINT,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-CSRF-Intent": "admin-login",
      },
      body: JSON.stringify({ email, password }),
    },
    options
  );
}

export async function requestAdminPasswordReset({ email }, options = {}) {
  return sendAdminRequest(
    options.endpoint ?? "/api/v1/admin/password-reset/request/",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-CSRF-Intent": "admin-password-reset",
      },
      body: JSON.stringify({ email }),
    },
    options
  );
}

export async function verifyAdminPasswordResetToken({ token }, options = {}) {
  return sendAdminRequest(
    options.endpoint ?? "/api/v1/admin/password-reset/verify/",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-CSRF-Intent": "admin-password-reset",
      },
      body: JSON.stringify({ token }),
    },
    options
  );
}

export async function confirmAdminPasswordReset({ token, password }, options = {}) {
  return sendAdminRequest(
    options.endpoint ?? "/api/v1/admin/password-reset/confirm/",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-CSRF-Intent": "admin-password-reset",
      },
      body: JSON.stringify({ token, password }),
    },
    options
  );
}

export async function logoutAdminRequest({ csrfToken }, options = {}) {
  return sendAdminRequest(
    options.endpoint ?? ADMIN_SESSION_ENDPOINT,
    {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        "X-CSRF-Token": csrfToken || "",
      },
    },
    options
  );
}

export async function fetchAdminUsersRequest(options = {}) {
  return sendAdminRequest(
    options.endpoint ?? ADMIN_USERS_ENDPOINT,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    },
    options
  );
}

export async function adminApiRequest(
  endpoint,
  { method = "GET", csrfToken = "", body = undefined } = {},
  options = {}
) {
  const headers = {
    Accept: "application/json",
  };
  if (method !== "GET" && method !== "HEAD" && csrfToken) {
    headers["X-CSRF-Token"] = csrfToken;
  }
  const init = {
    method,
    headers,
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  return sendAdminRequest(endpoint, init, options);
}

export async function uploadAdminMediaRequest(
  { file, alt = "", csrfToken = "" },
  options = {}
) {
  return sendAdminRequest(
    options.endpoint ?? "/api/v1/admin/media/",
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": file.type || "application/octet-stream",
        "X-CSRF-Token": csrfToken,
        "X-Media-Alt": String(alt || "").slice(0, 240),
      },
      body: file,
    },
    { timeoutMs: 25000, ...options }
  );
}
