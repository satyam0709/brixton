import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true, trim: true },
    slug: { type: String, required: true, index: true, trim: true, lowercase: true },
    routePrefix: {
      type: String,
      required: true,
      enum: ["service", "products"],
      default: "service",
    },
    legacyPath: { type: String, required: true, unique: true, trim: true },
    categorySlug: { type: String, required: true, index: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    sortOrder: { type: Number, required: true, default: 1, min: 1, index: true },
    thumbnail: { type: mongoose.Schema.Types.Mixed, default: null },
    featuredImage: { type: mongoose.Schema.Types.Mixed, default: null },
    overview: { type: String, default: "", maxlength: 10000 },
    types: { type: [mongoose.Schema.Types.Mixed], default: [] },
    sections: { type: [mongoose.Schema.Types.Mixed], default: [] },
    provisionalName: { type: Boolean, default: false },
    detailStatus: {
      type: String,
      enum: ["Present", "Empty"],
      default: "Empty",
    },
    imageStatus: {
      type: String,
      enum: ["Matched", "Missing"],
      default: "Missing",
    },
    seo: { type: mongoose.Schema.Types.Mixed, default: {} },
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
    collection: "cms_products",
    timestamps: true,
    bufferCommands: false,
    autoCreate: false,
    autoIndex: false,
    versionKey: false,
  }
);

productSchema.index({ status: 1, categorySlug: 1, sortOrder: 1 });

export const ProductModel =
  mongoose.models.CmsProduct || mongoose.model("CmsProduct", productSchema);
