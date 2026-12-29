import crypto from "node:crypto";
import mongoose from "mongoose";

const contentRevisionSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      default: () => `rev_${crypto.randomUUID().replaceAll("-", "")}`,
    },
    entityType: {
      type: String,
      required: true,
      enum: ["category", "product", "post", "page", "settings", "media", "enquiry", "redirect"],
      index: true,
    },
    entityId: { type: String, required: true, index: true },
    action: {
      type: String,
      required: true,
      enum: ["create", "update", "publish", "unpublish", "archive", "delete", "reorder", "upload", "seed", "status_change"],
    },
    version: { type: Number, default: 1, min: 1 },
    actorId: { type: String, default: null },
    actorEmail: { type: String, default: null },
    actorRole: { type: String, default: null },
    summary: { type: String, required: true, maxlength: 300 },
    changedFields: { type: [String], default: [] },
  },
  {
    collection: "cms_revisions",
    timestamps: { createdAt: true, updatedAt: false },
    bufferCommands: false,
    autoCreate: false,
    autoIndex: false,
    versionKey: false,
  }
);

contentRevisionSchema.index({ createdAt: -1 });

export const ContentRevisionModel =
  mongoose.models.CmsContentRevision ||
  mongoose.model("CmsContentRevision", contentRevisionSchema);
