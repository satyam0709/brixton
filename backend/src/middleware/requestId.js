import crypto from "node:crypto";

const SAFE_REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;

export function requestIdMiddleware(request, response, next) {
  const incomingId = request.get("x-request-id");
  const requestId =
    incomingId && SAFE_REQUEST_ID_PATTERN.test(incomingId.trim())
      ? incomingId.trim()
      : crypto.randomUUID();

  request.id = requestId;
  response.setHeader("x-request-id", requestId);
  next();
}
