export class AppError extends Error {
  constructor({ statusCode = 500, code = "INTERNAL_ERROR", message = "Unexpected server error", fields = undefined, details = undefined }) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.fields = fields;
    this.details = details;
  }
}

export function notFoundHandler(request, response) {
  response.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "Route not found",
      requestId: request.id,
    },
  });
}

export function errorHandler(error, request, response, _next) {
  if (error?.type === "entity.too.large") {
    response.status(413).json({
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: "Request body exceeds allowed size limit",
        requestId: request.id,
      },
    });
    return;
  }

  if (
    error?.type === "entity.parse.failed" ||
    (error instanceof SyntaxError && error.status === 400)
  ) {
    response.status(400).json({
      error: {
        code: "INVALID_JSON",
        message: "Malformed JSON request body",
        requestId: request.id,
      },
    });
    return;
  }

  if (error instanceof URIError) {
    response.status(400).json({
      error: {
        code: "MALFORMED_REQUEST",
        message: "Malformed request URL",
        requestId: request.id,
      },
    });
    return;
  }

  if (error instanceof AppError) {
    const payload = {
      code: error.code,
      message: error.message,
      requestId: request.id,
    };
    if (error.fields) {
      payload.fields = error.fields;
    }
    if (error.details) {
      payload.details = error.details;
    }
    response.status(error.statusCode).json({ error: payload });
    return;
  }

  response.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Unexpected server error",
      requestId: request.id,
    },
  });
}
