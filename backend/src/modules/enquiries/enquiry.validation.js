import { AppError } from "../../middleware/errors.js";

const ALLOWED_SOURCES = new Set(["product", "category", "contact"]);
const ALLOWED_BODY_KEYS = new Set([
  "source",
  "email",
  "name",
  "phone",
  "subject",
  "message",
  "productId",
  "categorySlug",
  "website",
]);

const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;
const EMAIL_PATTERN =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
const PHONE_PATTERN = /^[+\d\s()\-]{6,32}$/;
const PRODUCT_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CONTROL_OR_LINE_BREAK_PATTERN = /[\x00-\x1F\x7F\u2028\u2029]/;
const BAD_MESSAGE_CONTROL_PATTERN = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/;

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isAbsentOrEmptyString(value) {
  return value === undefined || value === null || value === "";
}

function throwValidationError(fields, message = "Invalid enquiry payload") {
  throw new AppError({
    statusCode: 422,
    code: "VALIDATION_ERROR",
    message,
    fields,
  });
}

function validateHeaderSafeText({
  rawValue,
  field,
  required,
  maxLength,
  errors,
}) {
  if (rawValue === undefined || rawValue === null) {
    if (required) {
      errors.push({ field, message: "is required" });
    }
    return null;
  }
  if (typeof rawValue !== "string") {
    errors.push({ field, message: "must be a string" });
    return null;
  }
  if (CONTROL_OR_LINE_BREAK_PATTERN.test(rawValue)) {
    errors.push({ field, message: "must not contain line breaks or control characters" });
    return null;
  }
  const trimmed = rawValue.trim();
  if (trimmed.length === 0) {
    if (required) {
      errors.push({ field, message: "is required" });
    }
    return null;
  }
  if (trimmed.length > maxLength) {
    errors.push({ field, message: `must be at most ${maxLength} characters` });
    return null;
  }
  return trimmed;
}

export function verifyEnquiryOrigin(request, { appOrigin, nodeEnv }) {
  const originHeader = request.get("origin");
  const refererHeader = request.get("referer");
  const rawCandidate = originHeader || refererHeader;

  if (!rawCandidate) {
    if (nodeEnv === "production") {
      throw new AppError({
        statusCode: 403,
        code: "FORBIDDEN_ORIGIN",
        message: "Cross-origin enquiry submission is not allowed",
      });
    }
    return;
  }

  let parsedOrigin;
  try {
    parsedOrigin = new URL(rawCandidate).origin;
  } catch {
    throw new AppError({
      statusCode: 403,
      code: "FORBIDDEN_ORIGIN",
      message: "Cross-origin enquiry submission is not allowed",
    });
  }

  if (parsedOrigin !== appOrigin) {
    throw new AppError({
      statusCode: 403,
      code: "FORBIDDEN_ORIGIN",
      message: "Cross-origin enquiry submission is not allowed",
    });
  }
}

export function validateIdempotencyKeyHeader(request) {
  const rawHeader = request.get("idempotency-key");
  if (typeof rawHeader !== "string" || CONTROL_OR_LINE_BREAK_PATTERN.test(rawHeader)) {
    throwValidationError(
      [
        {
          field: "Idempotency-Key",
          message: "header is required (8-128 chars: letters, digits, ., _, :, -)",
        },
      ],
      "Invalid request headers"
    );
  }
  const trimmed = rawHeader.trim();
  if (!IDEMPOTENCY_KEY_PATTERN.test(trimmed)) {
    throwValidationError(
      [
        {
          field: "Idempotency-Key",
          message: "header is required (8-128 chars: letters, digits, ., _, :, -)",
        },
      ],
      "Invalid request headers"
    );
  }
  return trimmed;
}

export function validateEnquiryPayload(body) {
  if (!isPlainObject(body)) {
    throw new AppError({
      statusCode: 400,
      code: "INVALID_PAYLOAD",
      message: "Request body must be a JSON object",
    });
  }

  const errors = [];
  for (const key of Object.keys(body)) {
    if (!ALLOWED_BODY_KEYS.has(key)) {
      errors.push({ field: key, message: "unexpected field" });
    }
  }

  if (body.website !== undefined && body.website !== null) {
    if (typeof body.website !== "string" || body.website.trim() !== "") {
      errors.push({ field: "website", message: "must be empty" });
    }
  }

  const source =
    typeof body.source === "string" ? body.source.trim().toLowerCase() : "";
  if (!ALLOWED_SOURCES.has(source)) {
    errors.push({
      field: "source",
      message: 'must be "product", "category", or "contact"',
    });
  }

  const rawEmail = body.email;
  let email = null;
  if (rawEmail === undefined || rawEmail === null) {
    errors.push({ field: "email", message: "is required" });
  } else if (typeof rawEmail !== "string") {
    errors.push({ field: "email", message: "must be a string" });
  } else if (CONTROL_OR_LINE_BREAK_PATTERN.test(rawEmail)) {
    errors.push({ field: "email", message: "must not contain line breaks or control characters" });
  } else {
    const normalizedEmail = rawEmail.trim().toLowerCase();
    if (normalizedEmail.length === 0) {
      errors.push({ field: "email", message: "is required" });
    } else if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
      errors.push({ field: "email", message: "must be a valid email address" });
    } else {
      email = normalizedEmail;
    }
  }

  let message = null;
  if (body.message === undefined || body.message === null) {
    errors.push({ field: "message", message: "is required" });
  } else if (typeof body.message !== "string") {
    errors.push({ field: "message", message: "must be a string" });
  } else {
    const normalizedMessage = body.message.replaceAll("\r\n", "\n");
    if (BAD_MESSAGE_CONTROL_PATTERN.test(normalizedMessage)) {
      errors.push({ field: "message", message: "must not contain control characters" });
    } else {
      const trimmedMessage = normalizedMessage.trim();
      if (trimmedMessage.length === 0) {
        errors.push({ field: "message", message: "is required" });
      } else if (trimmedMessage.length > 4000) {
        errors.push({ field: "message", message: "must be at most 4000 characters" });
      } else {
        message = trimmedMessage;
      }
    }
  }

  const isContact = source === "contact";
  const name = validateHeaderSafeText({
    rawValue: body.name,
    field: "name",
    required: isContact,
    maxLength: 100,
    errors,
  });

  const subject = validateHeaderSafeText({
    rawValue: body.subject,
    field: "subject",
    required: isContact,
    maxLength: 160,
    errors,
  });

  let phone = null;
  if (!isAbsentOrEmptyString(body.phone)) {
    const candidatePhone = validateHeaderSafeText({
      rawValue: body.phone,
      field: "phone",
      required: false,
      maxLength: 32,
      errors,
    });
    if (candidatePhone !== null) {
      const digitCount = (candidatePhone.match(/\d/g) || []).length;
      if (!PHONE_PATTERN.test(candidatePhone) || digitCount < 6) {
        errors.push({
          field: "phone",
          message: "must be a valid phone number (6-32 chars, digits and + - ( ) spaces)",
        });
      } else {
        phone = candidatePhone;
      }
    }
  }

  let productId = null;
  let categorySlug = null;

  if (source === "product") {
    const candidateProductId = validateHeaderSafeText({
      rawValue: body.productId,
      field: "productId",
      required: true,
      maxLength: 100,
      errors,
    });
    if (candidateProductId !== null) {
      if (!PRODUCT_ID_PATTERN.test(candidateProductId)) {
        errors.push({ field: "productId", message: "must be a valid product identifier" });
      } else {
        productId = candidateProductId;
      }
    }
    if (!isAbsentOrEmptyString(body.categorySlug)) {
      errors.push({
        field: "categorySlug",
        message: "must not be provided for product enquiries",
      });
    }
  } else if (source === "category") {
    const candidateCategorySlug = validateHeaderSafeText({
      rawValue: body.categorySlug,
      field: "categorySlug",
      required: true,
      maxLength: 160,
      errors,
    });
    if (candidateCategorySlug !== null) {
      if (!SLUG_PATTERN.test(candidateCategorySlug)) {
        errors.push({ field: "categorySlug", message: "must be a valid lowercase category slug" });
      } else {
        categorySlug = candidateCategorySlug;
      }
    }
    if (!isAbsentOrEmptyString(body.productId)) {
      errors.push({
        field: "productId",
        message: "must not be provided for category enquiries",
      });
    }
  } else if (source === "contact") {
    if (!isAbsentOrEmptyString(body.productId)) {
      errors.push({
        field: "productId",
        message: "must not be provided for contact enquiries",
      });
    }
    if (!isAbsentOrEmptyString(body.categorySlug)) {
      errors.push({
        field: "categorySlug",
        message: "must not be provided for contact enquiries",
      });
    }
  }

  if (errors.length > 0) {
    throwValidationError(errors);
  }

  return {
    source,
    email,
    name,
    phone,
    subject,
    message,
    productId,
    categorySlug,
  };
}
