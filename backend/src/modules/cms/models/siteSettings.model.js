import mongoose from "mongoose";

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "default" },
    brandName: { type: String, required: true, trim: true, maxlength: 140 },
    logos: { type: mongoose.Schema.Types.Mixed, default: {} },
    homeHeaderMode: {
      type: String,
      enum: ["minimal", "full"],
      default: "minimal",
    },
    contact: { type: mongoose.Schema.Types.Mixed, default: {} },
    socials: { type: [mongoose.Schema.Types.Mixed], default: [] },
    navigation: { type: [mongoose.Schema.Types.Mixed], default: [] },
    footer: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: {
      type: String,
      required: true,
      enum: ["draft", "published"],
      default: "draft",
      index: true,
    },
    approved: { type: Boolean, required: true, default: false },
    approvalFlags: { type: [String], default: [] },
    version: { type: Number, required: true, default: 1, min: 1 },
  },
  {
    collection: "cms_settings",
    timestamps: true,
    bufferCommands: false,
    autoCreate: false,
    autoIndex: false,
    versionKey: false,
  }
);

export const SiteSettingsModel =
  mongoose.models.CmsSettings || mongoose.model("CmsSettings", siteSettingsSchema);
