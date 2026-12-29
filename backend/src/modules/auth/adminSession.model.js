import crypto from "node:crypto";
import mongoose from "mongoose";

const adminSessionSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      default: () => `ses_${crypto.randomUUID().replaceAll("-", "")}`,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    csrfNonce: {
      type: String,
      required: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    idleExpiresAt: {
      type: Date,
      required: true,
    },
    lastSeenAt: {
      type: Date,
      required: true,
    },
    userAgentHint: {
      type: String,
      default: null,
      maxlength: 120,
    },
  },
  {
    collection: "admin_sessions",
    timestamps: true,
    bufferCommands: false,
    autoCreate: false,
    autoIndex: false,
    versionKey: false,
  }
);

adminSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AdminSessionModel =
  mongoose.models.AdminSession || mongoose.model("AdminSession", adminSessionSchema);
