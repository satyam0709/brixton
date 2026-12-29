import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, index: true, trim: true, lowercase: true },
    legacyPath: { type: String, required: true, unique: true, trim: true },
    sortOrder: { type: Number, required: true, default: 1, min: 1, index: true },
    image: { type: mongoose.Schema.Types.Mixed, default: null },
    status: {
      type: String,
      required: true,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },
    approved: { type: Boolean, required: true, default: false },
    approvalFlags: { type: [String], default: [] },
    everPublished: { type: Boolean, required: true, default: false },
    version: { type: Number, required: true, default: 1, min: 1 },
  },
  {
    collection: "cms_categories",
    timestamps: true,
    bufferCommands: false,
    autoCreate: false,
    autoIndex: false,
    versionKey: false,
  }
);

export const CategoryModel =
  mongoose.models.CmsCategory || mongoose.model("CmsCategory", categorySchema);
