import crypto from "node:crypto";
import { EnquiryModel, serializeEnquiry } from "./enquiry.model.js";

function normalizeText(value) {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function computeEnquiryPayloadHash(input) {
  const canonicalPayload = {
    source: input.source,
    email: String(input.email || "").trim().toLowerCase(),
    name: normalizeText(input.name),
    phone: normalizeText(input.phone),
    subject: normalizeText(input.subject),
    message: normalizeText(input.message),
    productId: normalizeText(input.productId),
    categorySlug: normalizeText(input.categorySlug),
  };
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(canonicalPayload))
    .digest("hex");
}

export function createEnquiryRepository(Model = EnquiryModel) {
  const indexPromisesByDb = new WeakMap();

  function ensureIndexes() {
    const dbHandle = Model.db?.db;
    if (!dbHandle || Model.db?.readyState !== 1) {
      return Promise.resolve();
    }
    if (!indexPromisesByDb.has(dbHandle)) {
      const initPromise = Model.createIndexes().catch((error) => {
        indexPromisesByDb.delete(dbHandle);
        throw error;
      });
      indexPromisesByDb.set(dbHandle, initPromise);
    }
    return indexPromisesByDb.get(dbHandle);
  }

  async function findById(id) {
    const document = await Model.findOne({ id }).lean();
    return serializeEnquiry(document);
  }

  async function findByIdempotencyKey(idempotencyKey) {
    const document = await Model.findOne({ idempotencyKey }).lean();
    return document ? { raw: document, enquiry: serializeEnquiry(document) } : null;
  }

  async function createEnquiry(input) {
    await ensureIndexes();
    const payloadHash = input.payloadHash || computeEnquiryPayloadHash(input);
    const idempotencyKey = String(input.idempotencyKey || "").trim();

    const docToInsert = {
      ...(input.id ? { id: input.id } : {}),
      source: input.source,
      email: String(input.email || "").trim().toLowerCase(),
      name: normalizeText(input.name),
      phone: normalizeText(input.phone),
      subject: normalizeText(input.subject),
      message: normalizeText(input.message),
      productId: normalizeText(input.productId),
      categorySlug: normalizeText(input.categorySlug),
      productNameSnapshot: normalizeText(input.productNameSnapshot),
      idempotencyKey,
      payloadHash,
      status: input.status || "received",
      deliveryStatus: input.deliveryStatus || "pending",
      mailJob: {
        attempts: 0,
        nextAttemptAt: new Date(),
        leaseUntil: null,
        state: "pending",
        providerMessageId: null,
        lastError: null,
      },
    };

    try {
      const created = await Model.create(docToInsert);
      return {
        enquiry: serializeEnquiry(created),
        created: true,
      };
    } catch (error) {
      if (error && error.code === 11000 && idempotencyKey) {
        const existing = await Model.findOne({ idempotencyKey }).lean();
        if (existing) {
          if (existing.payloadHash === payloadHash) {
            return {
              enquiry: serializeEnquiry(existing),
              created: false,
            };
          }
          const conflictError = new Error(
            "Idempotency key was already used with a different payload"
          );
          conflictError.code = "IDEMPOTENCY_CONFLICT";
          conflictError.statusCode = 409;
          throw conflictError;
        }
      }
      throw error;
    }
  }

  async function expireExhaustedLeases(now = new Date(), maxAttempts = 5) {
    const result = await Model.updateMany(
      {
        "mailJob.state": "leased",
        "mailJob.leaseUntil": { $lte: now },
        "mailJob.attempts": { $gte: maxAttempts },
      },
      {
        $set: {
          deliveryStatus: "failed",
          "mailJob.state": "failed",
          "mailJob.leaseUntil": null,
          "mailJob.lastError": "Delivery lease expired after maximum attempts",
        },
      }
    );
    return result.modifiedCount ?? 0;
  }

  async function claimNextDueMailJob({
    now = new Date(),
    leaseDurationMs = 30000,
    maxAttempts = 5,
  } = {}) {
    const leaseUntil = new Date(now.getTime() + leaseDurationMs);
    const claimed = await Model.findOneAndUpdate(
      {
        "mailJob.attempts": { $lt: maxAttempts },
        $or: [
          {
            "mailJob.state": "pending",
            "mailJob.nextAttemptAt": { $lte: now },
          },
          {
            "mailJob.state": "leased",
            "mailJob.leaseUntil": { $lte: now },
          },
        ],
      },
      {
        $set: {
          deliveryStatus: "sending",
          "mailJob.state": "leased",
          "mailJob.leaseUntil": leaseUntil,
        },
        $inc: {
          "mailJob.attempts": 1,
        },
      },
      {
        sort: { "mailJob.nextAttemptAt": 1, createdAt: 1 },
        returnDocument: "after",
      }
    ).lean();
    return serializeEnquiry(claimed);
  }

  async function markMailJobSent(id, { providerMessageId }) {
    const updated = await Model.findOneAndUpdate(
      { id },
      {
        $set: {
          deliveryStatus: "sent",
          "mailJob.state": "sent",
          "mailJob.leaseUntil": null,
          "mailJob.providerMessageId": providerMessageId || null,
          "mailJob.lastError": null,
        },
      },
      { returnDocument: "after" }
    ).lean();
    return serializeEnquiry(updated);
  }

  async function markMailJobRetryOrFailed(
    id,
    { attempts, maxAttempts, nextAttemptAt, redactedError }
  ) {
    const permanentFailure = attempts >= maxAttempts;
    const updateSet = permanentFailure
      ? {
          deliveryStatus: "failed",
          "mailJob.state": "failed",
          "mailJob.leaseUntil": null,
          "mailJob.lastError": redactedError,
        }
      : {
          deliveryStatus: "pending",
          "mailJob.state": "pending",
          "mailJob.leaseUntil": null,
          "mailJob.nextAttemptAt": nextAttemptAt,
          "mailJob.lastError": redactedError,
        };

    const updated = await Model.findOneAndUpdate(
      { id },
      { $set: updateSet },
      { returnDocument: "after" }
    ).lean();

    return {
      permanentFailure,
      enquiry: serializeEnquiry(updated),
    };
  }

  async function listFailedOrRetryingJobs({
    includeRetrying = false,
    limit = 50,
  } = {}) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
    const filter = includeRetrying
      ? {
          "mailJob.state": { $in: ["failed", "pending", "leased"] },
          "mailJob.attempts": { $gt: 0 },
        }
      : { "mailJob.state": "failed" };

    const documents = await Model.find(filter)
      .sort({ updatedAt: -1 })
      .limit(safeLimit)
      .lean();
    return documents.map(serializeEnquiry);
  }

  async function requeueFailedJob(id, now = new Date()) {
    const updated = await Model.findOneAndUpdate(
      { id, "mailJob.state": "failed" },
      {
        $set: {
          deliveryStatus: "pending",
          "mailJob.state": "pending",
          "mailJob.attempts": 0,
          "mailJob.nextAttemptAt": now,
          "mailJob.leaseUntil": null,
          "mailJob.lastError": null,
        },
      },
      { returnDocument: "after" }
    ).lean();
    return serializeEnquiry(updated);
  }

  async function countEnquiries(filter = {}) {
    return Model.countDocuments(filter);
  }

  async function listEnquiries({ limit = 50 } = {}) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
    const documents = await Model.find({})
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .lean();
    return documents.map(serializeEnquiry);
  }

  return {
    createEnquiry,
    findById,
    findByIdempotencyKey,
    expireExhaustedLeases,
    claimNextDueMailJob,
    markMailJobSent,
    markMailJobRetryOrFailed,
    listFailedOrRetryingJobs,
    requeueFailedJob,
    countEnquiries,
    listEnquiries,
  };
}
