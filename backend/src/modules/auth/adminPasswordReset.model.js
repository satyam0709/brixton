import crypto from "node:crypto";
import mongoose from "mongoose";

const adminPasswordResetSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      default: () => `pwr_${crypto.randomUUID().replaceAll("-", "")}`,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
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
    usedAt: {
      type: Date,
      default: null,
    },
    requestedIpHint: {
      type: String,
      default: null,
      maxlength: 64,
    },
  },
  {
    collection: "admin_password_resets",
    timestamps: true,
    bufferCommands: false,
    autoCreate: false,
    autoIndex: false,
    versionKey: false,
  }
);

adminPasswordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AdminPasswordResetModel =
  mongoose.models.AdminPasswordReset ||
  mongoose.model("AdminPasswordReset", adminPasswordResetSchema);
