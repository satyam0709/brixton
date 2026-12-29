const ENQUIRIES_ENDPOINT = "/api/v1/enquiries/";
const DEFAULT_SUBMIT_TIMEOUT_MS = 10000;

function normalizeText(value) {
  return typeof value === "string" ? value.replaceAll("\r\n", "\n").trim() : "";
}

export function buildSubmissionIntentSignature(payload = {}) {
  return JSON.stringify({
    source: normalizeText(payload.source).toLowerCase(),
    email: normalizeText(payload.email).toLowerCase(),
    name: normalizeText(payload.name),
    phone: normalizeText(payload.phone),
    subject: normalizeText(payload.subject),
    message: normalizeText(payload.message),
    productId: normalizeText(payload.productId),
    categorySlug: normalizeText(payload.categorySlug).toLowerCase(),
  });
}

export function generateIdempotencyKey() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return `enq-${globalThis.crypto.randomUUID()}`;
  }
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return `enq-${hex}`;
  }
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 12);
  return `enq-${timestamp}-${randomPart}`;
}

export function resolveSubmissionIntent(currentIntent, payload) {
  const signature = buildSubmissionIntentSignature(payload);
  if (currentIntent && currentIntent.signature === signature && currentIntent.key) {
    return currentIntent;
  }
  return {
    signature,
    key: generateIdempotencyKey(),
  };
}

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

export async function submitEnquiryRequest(payload, idempotencyKey, options = {}) {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const endpoint = options.endpoint ?? ENQUIRIES_ENDPOINT;
  const timeoutMs = options.timeoutMs ?? DEFAULT_SUBMIT_TIMEOUT_MS;

  if (typeof fetchImpl !== "function") {
    return {
      ok: false,
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message: "Unable to send your enquiry from this browser. Please contact us directly.",
      fieldErrors: {},
      requestId: null,
      resetIntent: false,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      return {
        ok: false,
        status: 504,
        code: "REQUEST_TIMEOUT",
        message: "The enquiry request timed out. Your entries were kept — please try again.",
        fieldErrors: {},
        requestId: null,
        resetIntent: false,
      };
    }
    return {
      ok: false,
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message:
        "Unable to reach the enquiry service right now. Your entries were kept — please try again shortly.",
      fieldErrors: {},
      requestId: null,
      resetIntent: false,
    };
  } finally {
    clearTimeout(timer);
  }

  const headerRequestId = response.headers?.get?.("x-request-id") || null;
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
        message:
          "The enquiry service is temporarily unavailable. Your entries were kept — please try again shortly.",
        fieldErrors: {},
        requestId: headerRequestId,
        resetIntent: false,
      };
    }
  }

  if (response.ok) {
    if (parsed?.data?.referenceId) {
      return {
        ok: true,
        status: response.status,
        data: parsed.data,
        meta: parsed.meta || { replayed: response.status === 200 },
      };
    }
    return {
      ok: false,
      status: 502,
      code: "INVALID_RESPONSE",
      message:
        "Received an unexpected confirmation response. Your entries were kept — please try again or contact us directly.",
      fieldErrors: {},
      requestId: headerRequestId,
      resetIntent: false,
    };
  }

  const errorBody = parsed?.error || {};
  const fieldErrors = mapFieldErrors(errorBody.fields);
  const requestId = errorBody.requestId || headerRequestId;
  const code = typeof errorBody.code === "string" && errorBody.code ? errorBody.code : "REQUEST_FAILED";

  if (response.status === 422) {
    return {
      ok: false,
      status: 422,
      code,
      message:
        typeof errorBody.message === "string" && errorBody.message
          ? "Please review the highlighted fields and try again."
          : "Please check your entries and try again.",
      fieldErrors,
      requestId,
      resetIntent: false,
    };
  }

  if (response.status === 429) {
    return {
      ok: false,
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many enquiries were sent recently. Please wait a moment and try again.",
      fieldErrors: {},
      requestId,
      resetIntent: false,
    };
  }

  if (response.status === 409) {
    return {
      ok: false,
      status: 409,
      code,
      message:
        "Your updated details conflicted with a previous request. Your entries were kept — please click Send Message again.",
      fieldErrors: {},
      requestId,
      resetIntent: true,
    };
  }

  if (response.status === 403) {
    return {
      ok: false,
      status: 403,
      code,
      message: "This enquiry could not be accepted from this address. Please reload and try again.",
      fieldErrors: {},
      requestId,
      resetIntent: false,
    };
  }

  if (response.status === 404) {
    return {
      ok: false,
      status: 404,
      code,
      message:
        typeof errorBody.message === "string" && errorBody.message
          ? errorBody.message
          : "The referenced item could not be found.",
      fieldErrors: {},
      requestId,
      resetIntent: false,
    };
  }

  if (response.status >= 500) {
    return {
      ok: false,
      status: response.status,
      code: code === "REQUEST_FAILED" ? "SERVICE_UNAVAILABLE" : code,
      message:
        "The enquiry service is temporarily unavailable. Your entries were kept — please try again shortly.",
      fieldErrors: {},
      requestId,
      resetIntent: false,
    };
  }

  return {
    ok: false,
    status: response.status,
    code,
    message:
      typeof errorBody.message === "string" && errorBody.message
        ? errorBody.message
        : "Unable to submit your enquiry. Please check your entries and try again.",
    fieldErrors,
    requestId,
    resetIntent: false,
  };
}
