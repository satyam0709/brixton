import { AppError } from "../../middleware/errors.js";

export function createEnquiryService({
  enquiryRepository,
  contentService,
  databaseConnection,
  onEnquiryCreated = null,
}) {
  async function resolveCatalogueTarget(payload) {
    if (payload.source === "product") {
      const product = await contentService.findVisibleProductById(payload.productId);
      if (!product) {
        throw new AppError({
          statusCode: 422,
          code: "VALIDATION_ERROR",
          message: "Invalid enquiry payload",
          fields: [
            {
              field: "productId",
              message: "Referenced product does not exist or is unavailable",
            },
          ],
        });
      }
      return { productNameSnapshot: product.name };
    }

    if (payload.source === "category") {
      const category = await contentService.findVisibleCategoryBySlug(payload.categorySlug);
      if (!category) {
        throw new AppError({
          statusCode: 422,
          code: "VALIDATION_ERROR",
          message: "Invalid enquiry payload",
          fields: [
            {
              field: "categorySlug",
              message: "Referenced category does not exist or is unavailable",
            },
          ],
        });
      }
      return { productNameSnapshot: null };
    }

    return { productNameSnapshot: null };
  }

  async function submitEnquiry({ idempotencyKey, payload }) {
    const { productNameSnapshot } = await resolveCatalogueTarget(payload);

    if (!databaseConnection || databaseConnection.readyState !== 1) {
      throw new AppError({
        statusCode: 503,
        code: "SERVICE_UNAVAILABLE",
        message: "Enquiry persistence is temporarily unavailable",
      });
    }

    let result;
    try {
      result = await enquiryRepository.createEnquiry({
        ...payload,
        idempotencyKey,
        productNameSnapshot,
      });
    } catch (error) {
      if (error && error.code === "IDEMPOTENCY_CONFLICT") {
        throw new AppError({
          statusCode: 409,
          code: "IDEMPOTENCY_CONFLICT",
          message: "Idempotency-Key was already used with a different request payload",
        });
      }
      throw new AppError({
        statusCode: 503,
        code: "SERVICE_UNAVAILABLE",
        message: "Enquiry persistence is temporarily unavailable",
      });
    }

    const { enquiry, created } = result;
    if (created && typeof onEnquiryCreated === "function") {
      setImmediate(() => {
        Promise.resolve(onEnquiryCreated(enquiry.id)).catch(() => {});
      });
    }

    return {
      statusCode: created ? 201 : 200,
      body: {
        data: {
          id: enquiry.id,
          referenceId: enquiry.id,
          source: enquiry.source,
          status: enquiry.status,
          createdAt: enquiry.createdAt,
        },
        meta: {
          replayed: !created,
        },
      },
    };
  }

  return {
    submitEnquiry,
  };
}
