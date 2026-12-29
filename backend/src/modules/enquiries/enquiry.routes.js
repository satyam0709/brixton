import express from "express";
import { AppError } from "../../middleware/errors.js";
import { validateEmptyQuery } from "../content/publicContent.validation.js";
import {
  validateEnquiryPayload,
  validateIdempotencyKeyHeader,
  verifyEnquiryOrigin,
} from "./enquiry.validation.js";

function requireJsonContentType(request, _response, next) {
  const contentType = request.get("content-type") || "";
  if (!/^application\/json\b/i.test(contentType.trim())) {
    next(
      new AppError({
        statusCode: 415,
        code: "UNSUPPORTED_MEDIA_TYPE",
        message: "Content-Type must be application/json",
      })
    );
    return;
  }
  next();
}

export function createEnquiryRouter({
  enquiryService,
  enquiryRateLimiter,
  appOrigin,
  nodeEnv,
}) {
  const router = express.Router();

  router.post(
    "/enquiries",
    requireJsonContentType,
    (request, _response, next) => {
      verifyEnquiryOrigin(request, { appOrigin, nodeEnv });
      next();
    },
    enquiryRateLimiter,
    async (request, response) => {
      validateEmptyQuery(request.query);
      const idempotencyKey = validateIdempotencyKeyHeader(request);
      const payload = validateEnquiryPayload(request.body);
      const result = await enquiryService.submitEnquiry({ idempotencyKey, payload });
      response.status(result.statusCode).json(result.body);
    }
  );

  return router;
}
