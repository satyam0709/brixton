import crypto from "node:crypto";
import mongoose from "mongoose";

const mailJobSchema = new mongoose.Schema(
  {
    attempts: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    nextAttemptAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    leaseUntil: {
      type: Date,
      default: null,
    },
    state: {
      type: String,
      required: true,
      enum: ["pending", "leased", "sent", "failed"],
      default: "pending",
    },
    providerMessageId: {
      type: String,
      default: null,
    },
    lastError: {
      type: String,
      default: null,
      maxlength: 500,
    },
  },
  { _id: false }
);

const enquirySchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      default: () => `enq_${crypto.randomUUID().replaceAll("-", "")}`,
    },
    source: {
      type: String,
      required: true,
      enum: ["product", "category", "contact"],
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    name: {
      type: String,
      default: null,
      trim: true,
      maxlength: 100,
    },
    phone: {
      type: String,
      default: null,
      trim: true,
      maxlength: 32,
    },
    subject: {
      type: String,
      default: null,
      trim: true,
      maxlength: 160,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    productId: {
      type: String,
      default: null,
      trim: true,
      index: true,
    },
    categorySlug: {
      type: String,
      default: null,
      trim: true,
    },
    productNameSnapshot: {
      type: String,
      default: null,
      trim: true,
      maxlength: 200,
    },
    status: {
      type: String,
      required: true,
      enum: ["received", "in_review", "responded", "archived"],
      default: "received",
      index: true,
    },
    deliveryStatus: {
      type: String,
      required: true,
      enum: ["pending", "sending", "sent", "failed"],
      default: "pending",
      index: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 128,
    },
    payloadHash: {
      type: String,
      required: true,
      trim: true,
    },
    version: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    mailJob: {
      type: mailJobSchema,
      required: true,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    bufferCommands: false,
    autoCreate: false,
    autoIndex: false,
    versionKey: false,
  }
);

enquirySchema.pre("validate", function validateBySource() {
  if (this.source === "product" && !this.productId) {
    this.invalidate("productId", "productId is required for product enquiries");
  }
  if (this.source === "category" && !this.categorySlug) {
    this.invalidate("categorySlug", "categorySlug is required for category enquiries");
  }
  if (this.source === "contact") {
    if (!this.name) {
      this.invalidate("name", "name is required for contact enquiries");
    }
    if (!this.subject) {
      this.invalidate("subject", "subject is required for contact enquiries");
    }
  }
});

enquirySchema.index({
  "mailJob.state": 1,
  "mailJob.nextAttemptAt": 1,
  "mailJob.leaseUntil": 1,
});
enquirySchema.index({ createdAt: -1 });

export const EnquiryModel =
  mongoose.models.Enquiry || mongoose.model("Enquiry", enquirySchema);

export function serializeEnquiry(document) {
  if (!document) {
    return null;
  }
  const plain =
    typeof document.toObject === "function" ? document.toObject() : document;
  return {
    id: plain.id,
    source: plain.source,
    email: plain.email,
    name: plain.name ?? null,
    phone: plain.phone ?? null,
    subject: plain.subject ?? null,
    message: plain.message,
    productId: plain.productId ?? null,
    categorySlug: plain.categorySlug ?? null,
    productNameSnapshot: plain.productNameSnapshot ?? null,
    status: plain.status,
    deliveryStatus: plain.deliveryStatus,
    version: plain.version ?? 1,
    idempotencyKey: plain.idempotencyKey,
    mailJob: plain.mailJob
      ? {
          attempts: plain.mailJob.attempts,
          nextAttemptAt:
            plain.mailJob.nextAttemptAt instanceof Date
              ? plain.mailJob.nextAttemptAt.toISOString()
              : plain.mailJob.nextAttemptAt,
          leaseUntil:
            plain.mailJob.leaseUntil instanceof Date
              ? plain.mailJob.leaseUntil.toISOString()
              : plain.mailJob.leaseUntil ?? null,
          state: plain.mailJob.state,
          providerMessageId: plain.mailJob.providerMessageId ?? null,
          lastError: plain.mailJob.lastError ?? null,
        }
      : null,
    createdAt:
      plain.createdAt instanceof Date
        ? plain.createdAt.toISOString()
        : plain.createdAt,
    updatedAt:
      plain.updatedAt instanceof Date
        ? plain.updatedAt.toISOString()
        : plain.updatedAt,
  };
}
