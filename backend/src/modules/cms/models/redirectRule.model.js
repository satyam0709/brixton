import crypto from "node:crypto";
import mongoose from "mongoose";

const redirectRuleSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      default: () => `red_${crypto.randomUUID().replaceAll("-", "")}`,
    },
    fromPath: { type: String, required: true, unique: true, index: true, trim: true },
    toPath: { type: String, required: true, trim: true },
    entityType: {
      type: String,
      required: true,
      enum: ["category", "product", "post"],
    },
    entityId: { type: String, required: true, index: true },
    statusCode: { type: Number, required: true, default: 308, enum: [308] },
  },
  {
    collection: "cms_redirects",
    timestamps: true,
    bufferCommands: false,
    autoCreate: false,
    autoIndex: false,
    versionKey: false,
  }
);

export const RedirectRuleModel =
  mongoose.models.CmsRedirectRule || mongoose.model("CmsRedirectRule", redirectRuleSchema);
