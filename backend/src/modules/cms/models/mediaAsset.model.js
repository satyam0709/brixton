import crypto from "node:crypto";
import mongoose from "mongoose";

const mediaAssetSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      default: () => `med_${crypto.randomUUID().replaceAll("-", "")}`,
    },
    fileName: { type: String, required: true, unique: true, trim: true },
    src: { type: String, required: true, unique: true, trim: true },
    mimeType: {
      type: String,
      required: true,
      enum: ["image/webp", "image/png", "image/jpeg"],
    },
    extension: {
      type: String,
      required: true,
      enum: ["webp", "png", "jpg"],
    },
    byteSize: { type: Number, required: true, min: 1 },
    width: { type: Number, required: true, min: 32, max: 6000 },
    height: { type: Number, required: true, min: 32, max: 6000 },
    alt: { type: String, default: "", maxlength: 240 },
    sha256: { type: String, required: true, index: true },
    uploadedBy: { type: String, default: null },
    version: { type: Number, required: true, default: 1, min: 1 },
  },
  {
    collection: "cms_media",
    timestamps: true,
    bufferCommands: false,
    autoCreate: false,
    autoIndex: false,
    versionKey: false,
  }
);

export const MediaAssetModel =
  mongoose.models.CmsMediaAsset || mongoose.model("CmsMediaAsset", mediaAssetSchema);
